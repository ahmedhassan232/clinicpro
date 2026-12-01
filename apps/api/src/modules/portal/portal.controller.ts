import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { EGYPT_PHONE_REGEX } from '@clinicpro/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PortalService } from './portal.service';

export class PortalLinkBody {
  @IsString()
  @Length(3, 40)
  mrn!: string;

  @Matches(EGYPT_PHONE_REGEX, { message: 'رقم الهاتف المصري غير صحيح.' })
  phone!: string;
}

export class PortalBookingBody {
  @IsString()
  clinicId!: string;

  @IsString()
  doctorId!: string;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsString()
  startsAt!: string;

  @IsString()
  endsAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class PortalCancelBody {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

/**
 * Patient-facing endpoints used by the patient mobile app.
 * Every response is scoped to the caller's own linked patient records.
 */
@ApiTags('Patient portal')
@ApiBearerAuth()
@Controller('portal')
export class PortalController {
  constructor(private readonly portal: PortalService) {}

  /** Linking is throttled: 5 attempts per minute per client. */
  @Post('link')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  link(@CurrentUser() user: { id: string }, @Body() dto: PortalLinkBody) {
    return this.portal.link(user.id, dto);
  }

  @Get('me')
  me(@CurrentUser() user: { id: string }) {
    return this.portal.myProfiles(user.id);
  }

  @Get('appointments')
  appointments(@CurrentUser() user: { id: string }, @Query('scope') scope?: 'upcoming' | 'past' | 'all') {
    return this.portal.listAppointments(user.id, scope ?? 'upcoming');
  }

  @Post('appointments')
  book(@CurrentUser() user: { id: string }, @Body() dto: PortalBookingBody) {
    return this.portal.book(user.id, dto);
  }

  @Post('appointments/:id/cancel')
  cancel(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: PortalCancelBody) {
    return this.portal.cancelAppointment(user.id, id, dto.reason);
  }

  @Get('prescriptions')
  prescriptions(@CurrentUser() user: { id: string }) {
    return this.portal.listPrescriptions(user.id);
  }

  @Get('invoices')
  invoices(@CurrentUser() user: { id: string }) {
    return this.portal.listInvoices(user.id);
  }

  @Get('lab-results')
  labResults(@CurrentUser() user: { id: string }) {
    return this.portal.listLabResults(user.id);
  }

  @Get('encounters')
  encounters(@CurrentUser() user: { id: string }) {
    return this.portal.listEncounters(user.id);
  }

  @Get('notifications')
  notifications(@CurrentUser() user: { id: string }) {
    return this.portal.listNotifications(user.id);
  }

  @Get('doctors')
  doctors(@CurrentUser() user: { id: string }, @Query('clinicId') clinicId: string) {
    return this.portal.listDoctors(user.id, clinicId);
  }

  @Get('availability')
  availability(
    @CurrentUser() user: { id: string },
    @Query('doctorId') doctorId: string,
    @Query('date') date: string,
  ) {
    return this.portal.availability(user.id, doctorId, date);
  }
}
