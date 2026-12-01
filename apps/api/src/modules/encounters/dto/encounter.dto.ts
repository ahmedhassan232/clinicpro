import { IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateEncounterDto {
  @IsString()
  patientId!: string;

  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsOptional()
  @IsString()
  appointmentId?: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  chiefComplaint?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  historyOfPresentIllness?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  examinationFindings?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  treatmentPlan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;
}

export class UpdateEncounterDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  chiefComplaint?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  historyOfPresentIllness?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  examinationFindings?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  treatmentPlan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;
}

export class AddDiagnosisDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  isPrimary?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddVitalsDto {
  @IsOptional()
  @IsNumber()
  temperature?: number;

  @IsOptional()
  @IsNumber()
  pulse?: number;

  @IsOptional()
  @IsNumber()
  bloodPressureSystolic?: number;

  @IsOptional()
  @IsNumber()
  bloodPressureDiastolic?: number;

  @IsOptional()
  @IsNumber()
  respiratoryRate?: number;

  @IsOptional()
  @IsNumber()
  oxygenSaturation?: number;

  @IsOptional()
  @IsNumber()
  weight?: number;

  @IsOptional()
  @IsNumber()
  height?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddNoteDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  templateId?: string;
}
