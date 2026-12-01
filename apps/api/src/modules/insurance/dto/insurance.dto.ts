import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export enum ClaimStatusDto {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PAID = 'PAID',
}

export class CreateInsuranceCompanyDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactPerson?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

export class UpdateInsuranceCompanyDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactPerson?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

export class CreateInsurancePlanDto {
  @IsString()
  companyId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  coveragePercent!: number;
}

export class CreatePatientInsuranceDto {
  @IsString()
  patientId!: string;

  @IsOptional()
  @IsString()
  planId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  membershipNumber!: string;

  @IsOptional()
  @IsDateString()
  coverageStart?: string;

  @IsOptional()
  @IsDateString()
  coverageEnd?: string;
}

export class CreateInsuranceClaimDto {
  @IsString()
  companyId!: string;

  @IsOptional()
  @IsString()
  patientId?: string;

  @IsOptional()
  @IsString()
  invoiceId?: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateInsuranceClaimDto {
  @IsEnum(ClaimStatusDto)
  status!: ClaimStatusDto;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
