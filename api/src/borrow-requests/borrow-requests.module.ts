import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BorrowRequestsController } from './borrow-requests.controller';
import { BorrowRequestsService } from './borrow-requests.service';

// PrismaService comes from the global PrismaModule; AuthModule provides the guards.
@Module({
  imports: [AuthModule],
  controllers: [BorrowRequestsController],
  providers: [BorrowRequestsService],
  exports: [BorrowRequestsService],
})
export class BorrowRequestsModule {}
