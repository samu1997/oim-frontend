import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { AdminRoutingModule } from './admin-routing.module';
import { MaterialModule } from '../material.module';

import { OrdersComponent } from './orders/orders.component';
import { UsersComponent } from './users/users.component';

@NgModule({
  declarations: [OrdersComponent, UsersComponent],
  imports: [CommonModule, AdminRoutingModule, ReactiveFormsModule, MaterialModule],
})
export class AdminModule {}
