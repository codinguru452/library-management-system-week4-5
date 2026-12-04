import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  author!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  isbn!: string;

  @IsInt()
  @Min(1)
  @Max(10000)
  totalCopies!: number;

  @IsInt()
  @Min(1)
  genreId!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2100)
  publishedYear?: number;
}
