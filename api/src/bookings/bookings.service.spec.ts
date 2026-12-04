import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingsService } from './bookings.service';

function createPrismaMock() {
  const mock: any = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn() },
  };
  mock.$transaction = jest.fn((callback: (tx: unknown) => unknown) => callback(mock));
  return mock;
}

// A date far in the future so the "not in the past" rule never fails.
const FUTURE_DATE = '2099-06-15';

describe('BookingsService.create', () => {
  let prisma: ReturnType<typeof createPrismaMock>;
  let service: BookingsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new BookingsService(prisma);
    prisma.space.findUnique.mockResolvedValue({ id: 1, name: 'Quiet Study Room' });
  });

  it('saves a CONFIRMED booking when there is no conflict', async () => {
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({ id: 10 });

    await service.create(7, { spaceId: 1, date: FUTURE_DATE, startTime: '10:00', endTime: '11:00' });

    expect(prisma.booking.create).toHaveBeenCalledWith({
      data: {
        userId: 7,
        spaceId: 1,
        date: new Date(`${FUTURE_DATE}T00:00:00.000Z`),
        startTime: '10:00',
        endTime: '11:00',
        status: BookingStatus.CONFIRMED,
      },
      include: { space: true },
    });
  });

  it('uses the overlap rule: existing.start < new.end AND existing.end > new.start', async () => {
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({ id: 10 });

    await service.create(7, { spaceId: 1, date: FUTURE_DATE, startTime: '10:00', endTime: '11:00' });

    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        date: new Date(`${FUTURE_DATE}T00:00:00.000Z`),
        status: BookingStatus.CONFIRMED,
        startTime: { lt: '11:00' },
        endTime: { gt: '10:00' },
      },
    });
  });

  it('throws ConflictException (HTTP 409) and does not save when the slot is taken', async () => {
    prisma.booking.findFirst.mockResolvedValue({ id: 3 });

    const promise = service.create(7, { spaceId: 1, date: FUTURE_DATE, startTime: '10:30', endTime: '11:30' });

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
    await expect(promise).rejects.toThrow('This space is already booked for that time');
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the space does not exist', async () => {
    prisma.space.findUnique.mockResolvedValue(null);
    await expect(
      service.create(7, { spaceId: 99, date: FUTURE_DATE, startTime: '10:00', endTime: '11:00' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an end time that is not after the start time', async () => {
    await expect(
      service.create(7, { spaceId: 1, date: FUTURE_DATE, startTime: '11:00', endTime: '11:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(7, { spaceId: 1, date: FUTURE_DATE, startTime: '12:00', endTime: '09:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('rejects a date in the past', async () => {
    await expect(
      service.create(7, { spaceId: 1, date: '2000-01-01', startTime: '10:00', endTime: '11:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an impossible calendar date', async () => {
    await expect(
      service.create(7, { spaceId: 1, date: '2099-02-31', startTime: '10:00', endTime: '11:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
