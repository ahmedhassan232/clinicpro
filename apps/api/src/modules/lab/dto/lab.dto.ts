import { IsArray, IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export enum OrderStatusDto {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class LabOrderItemDto {
  @IsString()
  @MaxLength(200)
  testName!: string;

  @IsOptional()
  @IsString()
  testCode?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;
}

export class CreateLabOrderDto {
  @IsString()
  patientId!: string;

  @IsOptional()
  @IsString()
  encounterId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LabOrderItemDto)
  items!: LabOrderItemDto[];
}

export class UpdateLabOrderDto {
  @IsEnum(OrderStatusDto)
  status!: OrderStatusDto;
}

export class CreateLabResultDto {
  @IsString()
  orderId!: string;

  @IsString()
  @MaxLength(200)
  testName!: string;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  referenceRange?: string;

  @IsOptional()
  isAbnormal?: boolean;

  @IsOptional()
  @IsString()
  fileUrl?: string;
}

export class CreateImagingOrderDto {
  @IsString()
  patientId!: string;

  @IsOptional()
  @IsString()
  encounterId?: string;

  @IsString()
  @MaxLength(120)
  modality!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bodyPart?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateImagingOrderDto {
  @IsEnum(OrderStatusDto)
  status!: OrderStatusDto;

  @IsOptional()
  @IsString()
  report?: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;
}
