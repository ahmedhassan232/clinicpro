import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { TenantContext } from '@clinicpro/types';

export interface AuthenticatedRequest {
  user: { id: string; email: string; fullName: string };
  tenant: TenantContext;
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string>;
  userAgent?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedRequest['user'] => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.user;
  },
);

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.tenant;
  },
);
