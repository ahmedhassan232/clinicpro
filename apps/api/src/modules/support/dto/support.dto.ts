import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export enum TicketPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum TicketStatusDto {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export class CreateSupportTicketDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  subject!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsEnum(TicketPriorityDto)
  priority?: TicketPriorityDto;

  @IsString()
  @MinLength(3)
  @MaxLength(3000)
  message!: string;
}

export class CreateSupportMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(3000)
  body!: string;
}

export class UpdateSupportTicketDto {
  @IsOptional()
  @IsEnum(TicketStatusDto)
  status?: TicketStatusDto;

  @IsOptional()
  @IsEnum(TicketPriorityDto)
  priority?: TicketPriorityDto;
}
