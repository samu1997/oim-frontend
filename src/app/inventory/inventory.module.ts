import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { InventoryRoutingModule } from './inventory-routing.module';
import { AddInventoryComponent } from './add-inventory/add-inventory.component';
import { ListInventoryComponent } from './list-inventory/list-inventory.component';

@NgModule({
  declarations: [AddInventoryComponent, ListInventoryComponent],
  imports: [CommonModule, InventoryRoutingModule],
})
export class InventoryModule {}
