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

export const loadCategory = createAction('[Inventory] Load category');
export const loadCategorySuccess = createAction(
  '[Inventory] Load category Success',
  props<{ category: string[] }>(),
);
export const loadCategoryFailure = createAction(
  '[Inventory] Load category Failure',
  props<{ error: any }>(),
);
