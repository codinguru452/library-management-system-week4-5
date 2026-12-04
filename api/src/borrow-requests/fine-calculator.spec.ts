import { calculateFine } from './fine-calculator';

const DAY = 24 * 60 * 60 * 1000;

describe('calculateFine', () => {
  const dueDate = new Date('2026-03-10T12:00:00.000Z');

  it('returns 0 when returned on time', () => {
    const returnDate = new Date(dueDate.getTime());
    expect(calculateFine(dueDate, returnDate)).toBe(0);
  });

  it('charges for each day late', () => {
    const returnDate = new Date(dueDate.getTime() + 3 * DAY);
    expect(calculateFine(dueDate, returnDate)).toBe(30);
  });

  it('returns 0 when returned early', () => {
    const returnDate = new Date(dueDate.getTime() - 5 * DAY);
    expect(calculateFine(dueDate, returnDate)).toBe(0);
  });

  it('charges a full day for a partial late day', () => {
    const oneHourLate = new Date(dueDate.getTime() + 60 * 60 * 1000);
    expect(calculateFine(dueDate, oneHourLate)).toBe(10);

    const twoAndAHalfDaysLate = new Date(dueDate.getTime() + 2.5 * DAY);
    expect(calculateFine(dueDate, twoAndAHalfDaysLate)).toBe(30);
  });

  it('uses a custom rate per day when given', () => {
    const returnDate = new Date(dueDate.getTime() + 2 * DAY);
    expect(calculateFine(dueDate, returnDate, 25)).toBe(50);
  });
});
