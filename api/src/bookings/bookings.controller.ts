import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/authenticated-request';

// Every route needs a valid JWT. @Roles(...) adds the librarian-only check where needed.
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('spaces')
  listSpaces() {
    return this.bookingsService.listSpaces();
  }

  @Post('bookings')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    // The user id comes from the verified token, never from the request body.
    return this.bookingsService.create(request.user.userId, dto);
  }

  @Get('bookings')
  findMine(@Req() request: AuthenticatedRequest) {
    return this.bookingsService.findMine(request.user.userId);
  }

  @Get('admin/bookings')
  @Roles(Role.LIBRARIAN)
  findAll() {
    return this.bookingsService.findAll();
  }
}
