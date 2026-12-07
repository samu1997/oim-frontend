import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authenticatedGuard } from '../core/guards/authenticated/authenticated.guard';
import { roleGuard } from '../core/guards/role/role.guard';
import { AddInventoryComponent } from './add-inventory/add-inventory.component';
import { ListInventoryComponent } from './list-inventory/list-inventory.component';

const routes: Routes = [
  {
    path: 'add',
    component: AddInventoryComponent,
    canActivate: [authenticatedGuard, roleGuard],
    data: { roles: ['warehouse', 'admin', 'superAdmin'] },
  },
  { path: 'list', component: ListInventoryComponent },
  { path: '', redirectTo: 'list', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InventoryRoutingModule {}
