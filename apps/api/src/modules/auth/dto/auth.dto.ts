import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import {
  EGYPT_CONTACT_PHONE_REGEX as SHARED_CONTACT_PHONE_REGEX,
  EGYPT_PHONE_REGEX as SHARED_PHONE_REGEX,
} from '@clinicpro/shared';

/** Re-exported from @clinicpro/shared so all surfaces validate phones identically. */
export const EGYPT_PHONE_REGEX = SHARED_PHONE_REGEX;
export const EGYPT_CONTACT_PHONE_REGEX = SHARED_CONTACT_PHONE_REGEX;

export class RegisterDto {
  @ApiProperty({ example: 'د. أحمد محمد' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: 'doctor@clinicpro.eg' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: '01012345678' })
  @IsOptional()
  @Matches(EGYPT_PHONE_REGEX, { message: 'رقم الهاتف المصري غير صحيح (11 رقمًا يبدأ بـ 01).' })
  phone?: string;

  @ApiProperty({ example: 'StrongPass123!', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'doctor@clinicpro.eg' })
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  password!: string;
}

export class RefreshDto {
  @ApiPropertyOptional({ description: 'Omitted when using HttpOnly cookie.' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'doctor@clinicpro.eg' })
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}
