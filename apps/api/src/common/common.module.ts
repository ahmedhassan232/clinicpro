import { Global, Module } from '@nestjs/common';
import { TenantService } from './services/tenant.service';

/**
 * Cross-cutting providers needed by nearly every feature module.
 * Global so feature modules do not have to re-import it.
 */
@Global()
@Module({
  providers: [TenantService],
  exports: [TenantService],
})
export class CommonModule {}
