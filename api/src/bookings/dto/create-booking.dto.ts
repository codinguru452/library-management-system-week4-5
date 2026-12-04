import { IsInt, Matches, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// The user id is not part of this DTO: it comes from the JWT.
export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId!: number;

  // Calendar date as YYYY-MM-DD, e.g. "2026-12-20".
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  date!: string;

  // 24-hour time as HH:mm, e.g. "09:30".
  @Matches(TIME_PATTERN, { message: 'startTime must be in HH:mm (24-hour) format' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'endTime must be in HH:mm (24-hour) format' })
  endTime!: string;
}
