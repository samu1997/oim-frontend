import { createAction, props } from '@ngrx/store';
import { InventoryFilter } from '../../models/inventory.model';

export const loadInventory = createAction(
  '[Inventory] Load Inventory',
  props<{ filter: InventoryFilter | undefined }>(),
);
export const loadInventorySuccess = createAction(
  '[Inventory] Load Inventory Success',
  props<{ items: any[] }>(),
);
export const loadInventoryFailure = createAction(
  '[Inventory] Load Inventory Failure',
  props<{ error: any }>(),
);
