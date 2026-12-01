import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { CashboxesController } from './cashboxes.controller';
import { CashboxesService } from './cashboxes.service';

@Module({
  controllers: [InvoicesController, PaymentsController, RefundsController, ExpensesController, CashboxesController],
  providers: [InvoicesService, PaymentsService, RefundsService, ExpensesService, CashboxesService],
  exports: [InvoicesService, PaymentsService],
})
export class FinanceModule {}
