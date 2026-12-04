import { BorrowStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

// A librarian can only send the new status. Any other field (such as fineAmount)
// is rejected by the global ValidationPipe (forbidNonWhitelisted).
export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus, {
    message: `status must be one of: ${Object.values(BorrowStatus).join(', ')}`,
  })
  status!: BorrowStatus;
}
