import { createAction, props } from '@ngrx/store';

export const loadInventory = createAction('[Inventory] Load Inventory');
export const loadInventorySuccess = createAction(
  '[Inventory] Load Inventory Success',
  props<{ items: any[] }>(),
);
export const loadInventoryFailure = createAction(
  '[Inventory] Load Inventory Failure',
  props<{ error: any }>(),
);
