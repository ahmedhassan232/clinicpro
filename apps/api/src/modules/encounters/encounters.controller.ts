import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { EncountersService } from './encounters.service';
import { AddDiagnosisDto, AddNoteDto, AddVitalsDto, CreateEncounterDto, UpdateEncounterDto } from './dto/encounter.dto';

@ApiTags('Medical Encounters')
@ApiBearerAuth()
@Controller('encounters')
export class EncountersController {
  constructor(private readonly encounters: EncountersService) {}

  @Post()
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateEncounterDto) {
    return this.encounters.create(tenant, user.id, dto);
  }

  @Get()
  @Permissions(PERMISSIONS.MEDICAL_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('patientId') patientId?: string) {
    return this.encounters.list(tenant, patientId);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.MEDICAL_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.encounters.getById(tenant, user.id, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  update(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateEncounterDto) {
    return this.encounters.update(tenant, user.id, id, dto);
  }

  @Post(':id/complete')
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  complete(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.encounters.complete(tenant, user.id, id);
  }

  @Post(':id/diagnoses')
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  addDiagnosis(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: AddDiagnosisDto) {
    return this.encounters.addDiagnosis(tenant, user.id, id, dto);
  }

  @Post(':id/vitals')
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  addVitals(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: AddVitalsDto) {
    return this.encounters.addVitals(tenant, user.id, id, dto);
  }

  @Post(':id/notes')
  @Permissions(PERMISSIONS.MEDICAL_WRITE)
  addNote(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: AddNoteDto) {
    return this.encounters.addNote(tenant, user.id, id, dto);
  }
}
