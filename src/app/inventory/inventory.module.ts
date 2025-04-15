import { isDevMode, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
// import { StoreModule } from '@ngrx/store';
// import { EffectsModule } from '@ngrx/effects';
// import { StoreDevtoolsModule } from '@ngrx/store-devtools';

import { InventoryRoutingModule } from './inventory-routing.module';
import { AddInventoryComponent } from './add-inventory/add-inventory.component';
import { ListInventoryComponent } from './list-inventory/list-inventory.component';
import { MaterialModule } from '../material.module';

// import { inventoryReducer } from '../core/states/inventory/inventory.reducer';
// import { InventoryEffects } from '../core/states/inventory/inventory.effects';

@NgModule({
  declarations: [AddInventoryComponent, ListInventoryComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InventoryRoutingModule,
    MaterialModule,
    // StoreModule.forFeature('inventory', inventoryReducer),
    // EffectsModule.forFeature([InventoryEffects]),
    // StoreDevtoolsModule.instrument({ maxAge: 25, logOnly: !isDevMode() }),
  ],
})
export class InventoryModule {}
