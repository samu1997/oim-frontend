import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { roleGuard } from '../core/guards/role/role.guard';
import { AuditLogComponent } from './audit/audit-log.component';
import { OrdersComponent } from './orders/orders.component';
import { QuotasComponent } from './quotas/quotas.component';
import { UsersComponent } from './users/users.component';

const routes: Routes = [
  {
    path: 'orders',
    component: OrdersComponent,
    canActivate: [roleGuard],
    data: { roles: ['admin', 'superAdmin', 'manager', 'warehouse'] },
  },
  {
    path: 'users',
    component: UsersComponent,
    canActivate: [roleGuard],
    data: { roles: ['admin', 'superAdmin'] },
  },
  {
    path: 'audit',
    component: AuditLogComponent,
    canActivate: [roleGuard],
    data: { roles: ['admin', 'superAdmin'] },
  },
  {
    path: 'quotas',
    component: QuotasComponent,
    canActivate: [roleGuard],
    data: { roles: ['admin', 'superAdmin'] },
  },
  { path: '', redirectTo: 'orders', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
