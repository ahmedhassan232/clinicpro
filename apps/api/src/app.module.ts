import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { CommonModule } from './common/common.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ClinicsModule } from './modules/clinics/clinics.module';
import { BranchesModule } from './modules/branches/branches.module';
import { RolesModule } from './modules/roles/roles.module';
import { DoctorsModule } from './modules/doctors/doctors.module';
import { PatientsModule } from './modules/patients/patients.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { EncountersModule } from './modules/encounters/encounters.module';
import { PrescriptionsModule } from './modules/prescriptions/prescriptions.module';
import { LabModule } from './modules/lab/lab.module';
import { ServicesModule } from './modules/services/services.module';
import { FinanceModule } from './modules/finance/finance.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PortalModule } from './modules/portal/portal.module';
import { HealthModule } from './modules/health/health.module';
import { InsuranceModule } from './modules/insurance/insurance.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { SupportModule } from './modules/support/support.module';

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    ClinicsModule,
    BranchesModule,
    RolesModule,
    DoctorsModule,
    PatientsModule,
    AppointmentsModule,
    EncountersModule,
    PrescriptionsModule,
    LabModule,
    ServicesModule,
    FinanceModule,
    ReportsModule,
    SubscriptionsModule,
    NotificationsModule,
    PortalModule,
    InsuranceModule,
    InventoryModule,
    SupportModule,
    HealthModule,
  ],
})
export class AppModule {}
