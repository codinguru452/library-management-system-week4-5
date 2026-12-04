import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { calculateFine } from './fine-calculator';

// How long a patron may keep a book once it is marked BORROWED.
export const LOAN_PERIOD_DAYS = 14;

// Which status changes are allowed. Anything not listed here is rejected.
//   REQUESTED -> APPROVED -> BORROWED -> RETURNED
// A request can be CANCELLED before the book is handed over, and a BORROWED book
// can become OVERDUE (and is then returned later).
export const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  [BorrowStatus.REQUESTED]: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
  [BorrowStatus.APPROVED]: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
  [BorrowStatus.BORROWED]: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
  [BorrowStatus.OVERDUE]: [BorrowStatus.RETURNED],
  [BorrowStatus.RETURNED]: [],
  [BorrowStatus.CANCELLED]: [],
};

// A patron may not have two open requests for the same book.
const OPEN_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // POST /borrow-requests
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) {
      throw new NotFoundException(`Book ${dto.bookId} was not found`);
    }

    const openRequest = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: book.id, status: { in: OPEN_STATUSES } },
    });
    if (openRequest) {
      throw new ConflictException('You already have an open borrow request for this book');
    }

    // bookTitle and bookAuthor are snapshots: they keep the values the book had today.
    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
        // status, requestDate and fineAmount use the database defaults.
      },
    });
  }

  // GET /borrow-requests (only the caller's own requests)
  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
    });
  }

  // GET /borrow-requests/:id
  async findOneForUser(userId: number, id: number) {
    return this.getOwnedRequest(userId, id);
  }

  // PATCH /borrow-requests/:id/cancel (patron cancels their own request)
  async cancelOwn(userId: number, id: number) {
    const request = await this.getOwnedRequest(userId, id);
    return this.changeStatus(request, BorrowStatus.CANCELLED);
  }

  // GET /admin/borrow-requests
  findAll() {
    return this.prisma.borrowRequest.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { requestDate: 'desc' },
    });
  }

  // PATCH /admin/borrow-requests/:id
  async updateStatus(id: number, newStatus: BorrowStatus) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) {
      throw new NotFoundException(`Borrow request ${id} was not found`);
    }
    return this.changeStatus(request, newStatus);
  }

  private async getOwnedRequest(userId: number, id: number) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) {
      throw new NotFoundException(`Borrow request ${id} was not found`);
    }
    if (request.userId !== userId) {
      throw new ForbiddenException('You can only access your own borrow requests');
    }
    return request;
  }

  // Applies a status change after checking that the transition is allowed.
  private async changeStatus(
    request: {
      id: number;
      bookId: number;
      status: BorrowStatus;
      dueDate: Date | null;
    },
    newStatus: BorrowStatus,
  ) {
    const allowed = ALLOWED_TRANSITIONS[request.status];
    if (!allowed.includes(newStatus)) {
      const allowedText = allowed.length > 0 ? allowed.join(', ') : 'none (this request is finished)';
      throw new BadRequestException(
        `Cannot change status from ${request.status} to ${newStatus}. Allowed next statuses: ${allowedText}`,
      );
    }

    // The server clock is the only clock we trust for dates.
    const now = new Date();
    const data: Prisma.BorrowRequestUpdateManyMutationInput = { status: newStatus };

    if (newStatus === BorrowStatus.BORROWED) {
      data.dueDate = new Date(now.getTime() + LOAN_PERIOD_DAYS * DAY_IN_MS);
    }

    if (newStatus === BorrowStatus.OVERDUE) {
      if (!request.dueDate || request.dueDate.getTime() >= now.getTime()) {
        throw new BadRequestException('A request can only be marked OVERDUE after its due date has passed');
      }
    }

    if (newStatus === BorrowStatus.RETURNED) {
      data.returnDate = now;
      // The fine comes from the stored due date and the server's own return date.
      // Nothing the client sends can change it.
      data.fineAmount = request.dueDate ? calculateFine(request.dueDate, now) : 0;
    }

    // One transaction: the request and the book's available copies change together or not at all.
    return this.prisma.$transaction(async (tx) => {
      if (newStatus === BorrowStatus.BORROWED) {
        const taken = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (taken.count === 0) {
          throw new ConflictException('No copies of this book are currently available');
        }
      }

      if (newStatus === BorrowStatus.RETURNED) {
        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      // "status: request.status" makes sure nobody else changed the request in the meantime
      // (for example two librarians pressing "returned" at the same moment).
      const updated = await tx.borrowRequest.updateMany({
        where: { id: request.id, status: request.status },
        data,
      });
      if (updated.count === 0) {
        throw new ConflictException('This borrow request was changed by someone else. Please reload and try again');
      }

      return tx.borrowRequest.findUniqueOrThrow({ where: { id: request.id } });
    });
  }
}
