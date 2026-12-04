/**
 * Calculates the overdue fine for a returned book.
 *
 * This is a "pure" function: it only looks at its inputs. It does not use
 * NestJS, Prisma or the database, which makes it easy to test.
 *
 * - Returned on or before the due date -> 0.
 * - Each started day after the due date counts as a full late day
 *   (Math.ceil), so 1 hour late is charged as 1 day.
 *
 * @param dueDate     the due date stored in the database
 * @param returnDate  the actual return date (set by the server)
 * @param ratePerDay  fine charged per late day (default 10)
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay = 10,
): number {
  const daysLate = Math.max(
    0,
    Math.ceil(
      (returnDate.getTime() - dueDate.getTime()) /
      (1000 * 60 * 60 * 24),
    ),
  );

  return daysLate * ratePerDay;
}
