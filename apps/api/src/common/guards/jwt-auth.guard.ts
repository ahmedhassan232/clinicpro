import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { verify } from 'jsonwebtoken';
import type { AppConfig } from '@clinicpro/config';
import { APP_CONFIG } from '../../config/config.module';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../services/tenant.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator';

interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Global authentication guard.
 * - Skips @Public() routes.
 * - Accepts Bearer token (mobile) or HttpOnly access_token cookie (web).
 * - Resolves the full TenantContext from the database on every request.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(req);
    if (!token) {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول أولًا.' });
    }

    let payload: JwtPayload;
    try {
      payload = verify(token, this.config.JWT_ACCESS_SECRET) as JwtPayload;
    } catch {
      throw new UnauthorizedException({ code: 'TOKEN_INVALID', message: 'انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.' });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, fullName: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ACCOUNT_INACTIVE', message: 'الحساب موقوف. تواصل مع إدارة العيادة.' });
    }

    const requestedClinicId =
      typeof req.headers['x-clinic-id'] === 'string' ? (req.headers['x-clinic-id'] as string) : undefined;
    const tenant = await this.tenantService.resolveTenant(user.id, requestedClinicId);

    req.user = { id: user.id, email: user.email, fullName: user.fullName };
    req.tenant = tenant;
    return true;
  }

  private extractToken(req: AuthenticatedRequest): string | null {
    const auth = req.headers['authorization'];
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      return auth.slice(7);
    }
    const cookie = req.cookies?.['access_token'];
    return typeof cookie === 'string' ? cookie : null;
  }
}
