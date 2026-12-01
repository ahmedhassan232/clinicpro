import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppointmentsModule } from '../appointments/appointments.module';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

@Module({
  imports: [
    AppointmentsModule,
    // In-memory throttling for the portal link endpoint. Swap in a Redis storage
    // (or a WAF rule) when running more than one API instance.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}
