import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(genreId?: string, search?: string, page = 1, limit = 10) {
    const where: Prisma.BookWhereInput = {};

    if (genreId !== undefined) {
      const parsedGenreId = Number(genreId);
      if (!Number.isInteger(parsedGenreId) || parsedGenreId < 1) {
        throw new BadRequestException('genreId must be a positive integer');
      }
      where.genreId = parsedGenreId;
    }

    if (search?.trim()) {
      where.OR = [
        { title: { contains: search.trim(), mode: 'insensitive' } },
        { author: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        include: { genre: true },
        orderBy: { title: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });
    if (!book) throw new NotFoundException(`Book ${id} was not found`);
    return book;
  }

  async create(dto: CreateBookDto) {
    try {
      return await this.prisma.book.create({
        data: {
          title: dto.title,
          author: dto.author,
          isbn: dto.isbn,
          totalCopies: dto.totalCopies,
          availableCopies: dto.totalCopies,
          genreId: dto.genreId,
          publishedYear: dto.publishedYear,
        },
        include: { genre: true },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);
    const data: Prisma.BookUncheckedUpdateInput = { ...dto };
    if (dto.totalCopies !== undefined) {
      const existing = await this.prisma.book.findUniqueOrThrow({ where: { id } });
      const borrowedCopies = existing.totalCopies - existing.availableCopies;
      if (dto.totalCopies < borrowedCopies) {
        throw new BadRequestException('totalCopies cannot be less than the number of borrowed copies');
      }
      data.availableCopies = dto.totalCopies - borrowedCopies;
    }
    try {
      return await this.prisma.book.update({
        where: { id },
        data,
        include: { genre: true },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async remove(id: number) {
    await this.findOne(id);
    try {
      return await this.prisma.book.delete({ where: { id } });
    } catch (error) {
      // Borrow requests keep a foreign key to the book, so a book with history cannot be deleted.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('This book has borrow requests and cannot be deleted');
      }
      throw error;
    }
  }

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('A book with that ISBN already exists');
      if (error.code === 'P2003') throw new BadRequestException('The selected genre does not exist');
      if (error.code === 'P2025') throw new NotFoundException('Book or related record was not found');
    }
    throw error;
  }
}
