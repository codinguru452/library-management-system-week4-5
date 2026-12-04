import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /spaces
  listSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  // POST /bookings
  async create(userId: number, dto: CreateBookingDto) {
    // 1. Validate the input on the server (never rely on the frontend alone).
    const date = this.parseDate(dto.date);
    if (dto.endTime <= dto.startTime) {
      // "HH:mm" strings sort correctly as text, so a plain comparison is enough.
      throw new BadRequestException('endTime must be later than startTime');
    }
    const today = new Date().toISOString().slice(0, 10);
    if (dto.date < today) {
      throw new BadRequestException('You cannot book a space on a date in the past');
    }

    try {
      // 2. Check for a conflict and save inside one SERIALIZABLE transaction.
      return await this.prisma.$transaction(
        async (tx) => {
          const space = await tx.space.findUnique({ where: { id: dto.spaceId } });
          if (!space) {
            throw new NotFoundException(`Space ${dto.spaceId} was not found`);
          }

          // Two time ranges overlap when each one starts before the other one ends.
          const conflict = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              date,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: dto.endTime },
              endTime: { gt: dto.startTime },
            },
          });

          if (conflict) {
            throw new ConflictException('This space is already booked for that time');
          }

          // 3. No conflict: save the booking.
          return tx.booking.create({
            data: {
              userId,
              spaceId: dto.spaceId,
              date,
              startTime: dto.startTime,
              endTime: dto.endTime,
              status: BookingStatus.CONFIRMED,
            },
            include: { space: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      // P2034 = the database detected two bookings racing for the same slot and
      // cancelled one of them. For the user this is simply a conflict.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('This space was just booked by someone else. Please try again');
      }
      throw error;
    }
  }

  // GET /bookings (only the caller's own bookings)
  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });
  }

  // GET /admin/bookings
  findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        space: true,
      },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });
  }

  // Turns "2026-12-20" into a Date at midnight UTC (stored in a DATE column).
  private parseDate(value: string): Date {
    const date = new Date(`${value}T00:00:00.000Z`);
    // Catches impossible dates such as 2026-02-31 (JavaScript would roll them over).
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException('date is not a real calendar date');
    }
    return date;
  }
}
