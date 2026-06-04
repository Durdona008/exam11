// src/auth/interfaces/jwt-payload.interface.ts
import { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;       // User ID
  email: string;
  username: string;
  role: Role;
  iat?: number;      // Issued at
  exp?: number;      // Expires at
}

export interface JwtRefreshPayload {
  sub: string;
  refreshToken?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
