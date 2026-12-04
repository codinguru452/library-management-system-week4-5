import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/authenticated-request';

// Every route needs a valid JWT. RolesGuard then checks @Roles(...) where it is present.
// Routes without @Roles are open to any logged-in user.
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  @Post('borrow-requests')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    // The user id comes from the verified token, never from the request body.
    return this.borrowRequestsService.create(request.user.userId, dto);
  }

  @Get('borrow-requests')
  findMine(@Req() request: AuthenticatedRequest) {
    return this.borrowRequestsService.findMine(request.user.userId);
  }

  @Get('borrow-requests/:id')
  findOne(@Req() request: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.borrowRequestsService.findOneForUser(request.user.userId, id);
  }

  @Patch('borrow-requests/:id/cancel')
  cancel(@Req() request: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.borrowRequestsService.cancelOwn(request.user.userId, id);
  }

  @Get('admin/borrow-requests')
  @Roles(Role.LIBRARIAN)
  findAll() {
    return this.borrowRequestsService.findAll();
  }

  @Patch('admin/borrow-requests/:id')
  @Roles(Role.LIBRARIAN)
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.borrowRequestsService.updateStatus(id, dto.status);
  }
}
