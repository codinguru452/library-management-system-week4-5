import { Role } from '@prisma/client';
import { Request } from 'express';

// The shape of request.user after JwtStrategy.validate() has run.
export interface AuthenticatedRequest extends Request {
  user: { userId: number; role: Role };
}
