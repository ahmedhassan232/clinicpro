import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { AdminController } from './admin.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  controllers: [SubscriptionsController, AdminController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
