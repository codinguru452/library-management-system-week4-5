import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService, LOAN_PERIOD_DAYS } from './borrow-requests.service';

const DAY = 24 * 60 * 60 * 1000;

// A tiny fake PrismaService. Each method is a jest mock we control in the tests.
function createPrismaMock() {
  const mock: any = {
    book: { findUnique: jest.fn(), updateMany: jest.fn(), update: jest.fn() },
    borrowRequest: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
  };
  // $transaction runs the callback with the same fake client.
  mock.$transaction = jest.fn((callback: (tx: unknown) => unknown) => callback(mock));
  return mock;
}

describe('BorrowRequestsService', () => {
  let prisma: ReturnType<typeof createPrismaMock>;
  let service: BorrowRequestsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new BorrowRequestsService(prisma);
  });

  describe('create', () => {
    it('copies the book title and author into the request', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 5, title: 'Clean Code', author: 'Robert C. Martin' });
      prisma.borrowRequest.findFirst.mockResolvedValue(null);
      prisma.borrowRequest.create.mockResolvedValue({ id: 1 });

      await service.create(7, { bookId: 5 });

      expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
        data: { userId: 7, bookId: 5, bookTitle: 'Clean Code', bookAuthor: 'Robert C. Martin' },
      });
    });

    it('throws NotFoundException when the book does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.create(7, { bookId: 99 })).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
    });

    it('rejects a second open request for the same book', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 5, title: 'A', author: 'B' });
      prisma.borrowRequest.findFirst.mockResolvedValue({ id: 3 });
      await expect(service.create(7, { bookId: 5 })).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('patron access', () => {
    it("forbids reading another patron's request", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, userId: 2 });
      await expect(service.findOneForUser(7, 1)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("forbids cancelling another patron's request", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, userId: 2, status: BorrowStatus.REQUESTED });
      await expect(service.cancelOwn(7, 1)).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.borrowRequest.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('throws NotFoundException for an unknown request', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus(1, BorrowStatus.APPROVED)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a transition that skips a step (REQUESTED -> RETURNED)', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.REQUESTED, dueDate: null });
      await expect(service.updateStatus(1, BorrowStatus.RETURNED)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects changes to a finished request', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.RETURNED, dueDate: null });
      await expect(service.updateStatus(1, BorrowStatus.BORROWED)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('sets a due date and takes one copy when marked BORROWED', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.APPROVED, dueDate: null });
      prisma.book.updateMany.mockResolvedValue({ count: 1 });
      prisma.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
      prisma.borrowRequest.findUniqueOrThrow.mockResolvedValue({ id: 1 });

      const before = Date.now();
      await service.updateStatus(1, BorrowStatus.BORROWED);

      const { data } = prisma.borrowRequest.updateMany.mock.calls[0][0];
      expect(data.status).toBe(BorrowStatus.BORROWED);
      const expectedDue = before + LOAN_PERIOD_DAYS * DAY;
      expect(Math.abs(data.dueDate.getTime() - expectedDue)).toBeLessThan(5000);
      expect(prisma.book.updateMany).toHaveBeenCalledWith({
        where: { id: 5, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });
    });

    it('refuses to mark BORROWED when no copy is available', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.APPROVED, dueDate: null });
      prisma.book.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.updateStatus(1, BorrowStatus.BORROWED)).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.borrowRequest.updateMany).not.toHaveBeenCalled();
    });

    it('calculates the fine on the server when a late book is returned', async () => {
      const dueDate = new Date(Date.now() - 3 * DAY); // due 3 days ago
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.BORROWED, dueDate });
      prisma.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
      prisma.borrowRequest.findUniqueOrThrow.mockResolvedValue({ id: 1 });

      await service.updateStatus(1, BorrowStatus.RETURNED);

      const { data } = prisma.borrowRequest.updateMany.mock.calls[0][0];
      expect(data.status).toBe(BorrowStatus.RETURNED);
      expect(data.returnDate).toBeInstanceOf(Date);
      expect(data.fineAmount).toBe(30);
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 5 },
        data: { availableCopies: { increment: 1 } },
      });
    });

    it('charges no fine when the book is returned before the due date', async () => {
      const dueDate = new Date(Date.now() + 5 * DAY);
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.BORROWED, dueDate });
      prisma.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
      prisma.borrowRequest.findUniqueOrThrow.mockResolvedValue({ id: 1 });

      await service.updateStatus(1, BorrowStatus.RETURNED);

      expect(prisma.borrowRequest.updateMany.mock.calls[0][0].data.fineAmount).toBe(0);
    });

    it('does not allow OVERDUE before the due date has passed', async () => {
      const dueDate = new Date(Date.now() + 2 * DAY);
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.BORROWED, dueDate });
      await expect(service.updateStatus(1, BorrowStatus.OVERDUE)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('allows OVERDUE after the due date has passed', async () => {
      const dueDate = new Date(Date.now() - DAY);
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.BORROWED, dueDate });
      prisma.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
      prisma.borrowRequest.findUniqueOrThrow.mockResolvedValue({ id: 1 });
      await expect(service.updateStatus(1, BorrowStatus.OVERDUE)).resolves.toBeDefined();
    });

    it('throws ConflictException if the request changed while updating', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 5, status: BorrowStatus.REQUESTED, dueDate: null });
      prisma.borrowRequest.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.updateStatus(1, BorrowStatus.APPROVED)).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
