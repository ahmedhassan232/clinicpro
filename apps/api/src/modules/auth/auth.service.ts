import { ConflictException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { sign } from 'jsonwebtoken';
import type { AppConfig } from '@clinicpro/config';
import { APP_CONFIG } from '../../config/config.module';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import { randomToken, sha256Hex } from '../../common/utils/crypto';
import type { AuthUser, LoginResponse } from '@clinicpro/types';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export interface SessionMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async register(dto: RegisterDto, meta: SessionMeta): Promise<LoginResponse> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new ConflictException({ code: 'EMAIL_TAKEN', message: 'هذا البريد الإلكتروني مسجل بالفعل.' });
    }
    if (dto.phone) {
      const phoneTaken = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
      if (phoneTaken) {
        throw new ConflictException({ code: 'PHONE_TAKEN', message: 'رقم الهاتف مسجل بالفعل.' });
      }
    }

    const passwordHash = await hash(dto.password, this.config.BCRYPT_ROUNDS);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        phone: dto.phone ?? null,
        fullName: dto.fullName,
        passwordHash,
      },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'auth.register',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return this.issueSession(user.id, meta);
  }

  async login(dto: LoginDto, meta: SessionMeta): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user || !(await compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ACCOUNT_INACTIVE', message: 'الحساب موقوف. تواصل مع إدارة العيادة.' });
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.log({
      actorId: user.id,
      action: 'auth.login',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    return this.issueSession(user.id, meta);
  }

  async logout(refreshToken: string, userId: string): Promise<void> {
    if (refreshToken) {
      await this.prisma.userSession.updateMany({
        where: { tokenHash: sha256Hex(refreshToken), userId },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit.log({ actorId: userId, action: 'auth.logout', entityType: 'User', entityId: userId });
  }

  async refresh(refreshToken: string, meta: SessionMeta): Promise<LoginResponse> {
    if (!refreshToken) {
      throw new UnauthorizedException({ code: 'REFRESH_MISSING', message: 'رمز التحديث مفقود.' });
    }
    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash: sha256Hex(refreshToken) },
      include: { user: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException({ code: 'REFRESH_INVALID', message: 'انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.' });
    }
    if (session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ACCOUNT_INACTIVE', message: 'الحساب موقوف.' });
    }
    // Rotate: revoke old session, issue a fresh one.
    await this.prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return this.issueSession(session.userId, meta);
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Always return the same message to prevent account enumeration.
    if (user && user.status === 'ACTIVE') {
      const rawToken = randomToken();
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256Hex(rawToken),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      // In production this token is delivered by email/SMS via NotificationsService.
      // It is logged here ONLY in non-production for local development.
      if (this.config.NODE_ENV !== 'production') {
        this.logger.warn(`[DEV] Password reset token for ${user.email}: ${rawToken}`);
      }
      await this.audit.log({ actorId: user.id, action: 'auth.forgot_password', entityType: 'User', entityId: user.id });
    }
    return { message: 'إذا كان البريد مسجلًا، ستصلك رسالة لاستعادة كلمة المرور.' };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256Hex(token) },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedException({ code: 'RESET_INVALID', message: 'رابط الاستعادة غير صحيح أو منتهي.' });
    }
    const passwordHash = await hash(newPassword, this.config.BCRYPT_ROUNDS);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.userSession.updateMany({ where: { userId: record.userId }, data: { revokedAt: new Date() } }),
    ]);
    await this.audit.log({ actorId: record.userId, action: 'auth.reset_password', entityType: 'User', entityId: record.userId });
    return { message: 'تم تغيير كلمة المرور بنجاح. سجّل الدخول الآن.' };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'الحساب غير موجود.' });
    const tenant = await this.tenantService.resolveTenant(userId);
    // Doctors are linked to their staff record so the mobile app can show "my schedule".
    const doctor = await this.prisma.doctor.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true, fullName: true, clinicId: true },
    });
    const { passwordHash: _omit, mfaSecret: _omit2, ...safe } = user;
    void _omit;
    void _omit2;
    return { user: safe, tenant, doctor };
  }

  private async issueSession(userId: string, meta: SessionMeta): Promise<LoginResponse> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const rawRefresh = randomToken();
    const expiresAt = new Date(Date.now() + this.config.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
    await this.prisma.userSession.create({
      data: {
        userId,
        tokenHash: sha256Hex(rawRefresh),
        expiresAt,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      },
    });
    const accessToken = sign(
      { sub: user.id, email: user.email },
      this.config.JWT_ACCESS_SECRET,
      { expiresIn: this.config.JWT_ACCESS_TTL },
    );
    const tenant = await this.tenantService.resolveTenant(userId);
    const safeUser: AuthUser = {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      isActive: user.status === 'ACTIVE',
      emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
    return {
      user: safeUser,
      accessToken,
      refreshToken: rawRefresh,
      expiresIn: this.config.JWT_ACCESS_TTL,
      tenant,
    };
  }
}
