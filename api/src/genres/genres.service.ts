import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateGenreDto) {
    try {
      return await this.prisma.genre.create({ data: dto });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A genre with that name or slug already exists');
      }
      throw error;
    }
  }

  findAll() {
    return this.prisma.genre.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: { books: true },
    });
    if (!genre) throw new NotFoundException(`Genre ${id} was not found`);
    return genre;
  }

  async update(id: number, dto: UpdateGenreDto) {
    await this.ensureExists(id);
    try {
      return await this.prisma.genre.update({ where: { id }, data: dto });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A genre with that name or slug already exists');
      }
      throw error;
    }
  }

  async remove(id: number) {
    await this.ensureExists(id);
    try {
      return await this.prisma.genre.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('This genre still has books. Move or delete those books first.');
      }
      throw error;
    }
  }

  private async ensureExists(id: number) {
    const genre = await this.prisma.genre.findUnique({ where: { id }, select: { id: true } });
    if (!genre) throw new NotFoundException(`Genre ${id} was not found`);
  }
}
