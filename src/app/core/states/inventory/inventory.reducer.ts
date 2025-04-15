import { Action, createReducer, on } from '@ngrx/store';
import { loadInventory, loadInventorySuccess, loadInventoryFailure } from './inventory.actions';
import { initialInventoryState, InventoryState } from './inventory.state';

const _inventoryReducer = createReducer(
  initialInventoryState,
  on(loadInventory, state => ({ ...state, loading: true })),
  on(loadInventorySuccess, (state, { items }) => ({
    ...state,
    items,
    loading: false,
  })),
  on(loadInventoryFailure, (state, { error }) => ({
    ...state,
    error,
    loading: false,
  })),
);

export function inventoryReducer(state: InventoryState | undefined, action: Action<string>) {
  return _inventoryReducer(state, action);
}
