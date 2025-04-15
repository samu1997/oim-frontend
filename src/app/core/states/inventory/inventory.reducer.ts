import { createReducer, on } from '@ngrx/store';
import * as InventoryActions from './inventory.actions';
import { initialInventoryState } from './inventory.state';

export const inventoryReducer = createReducer(
  initialInventoryState,
  on(InventoryActions.loadInventory, state => ({ ...state, loading: true })),
  on(InventoryActions.loadInventorySuccess, (state, { items }) => ({
    ...state,
    items,
    loading: false,
  })),
  on(InventoryActions.loadInventoryFailure, (state, { error }) => ({
    ...state,
    error,
    loading: false,
  })),
);
