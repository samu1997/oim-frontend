import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { AdminRoutingModule } from './admin-routing.module';
import { MaterialModule } from '../material.module';

import { AuditLogComponent } from './audit/audit-log.component';
import { OrdersComponent } from './orders/orders.component';
import { QuotasComponent } from './quotas/quotas.component';
import { UsersComponent } from './users/users.component';

@NgModule({
  declarations: [AuditLogComponent, OrdersComponent, QuotasComponent, UsersComponent],
  imports: [CommonModule, AdminRoutingModule, ReactiveFormsModule, MaterialModule],
})
export class AdminModule {}
