// src/auth/guards/jwt-auth.guard.ts
import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any) {
    if (err || !user) {
      throw err || new UnauthorizedException('Access token is invalid or expired');
    }
    return user;
  }
}

// ─── Local Guard ─────────────────────────────────────────────────────────────
// src/auth/guards/local-auth.guard.ts — embedded
import { Injectable as Inj2 } from '@nestjs/common';
import { AuthGuard as AG2 } from '@nestjs/passport';

@Inj2()
export class LocalAuthGuard extends AG2('local') {}

// ─── JWT Refresh Guard ────────────────────────────────────────────────────────
// src/auth/guards/jwt-refresh.guard.ts — embedded
import { Injectable as Inj3 } from '@nestjs/common';
import { AuthGuard as AG3 } from '@nestjs/passport';

@Inj3()
export class JwtRefreshGuard extends AG3('jwt-refresh') {}
