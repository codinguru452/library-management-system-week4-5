import { IsInt, Min } from 'class-validator';

// Only the book id is accepted. The user id comes from the JWT, the title and
// author are copied from the database, and the fine is always calculated by the server.
export class CreateBorrowRequestDto {
  @IsInt()
  @Min(1)
  bookId!: number;
}
