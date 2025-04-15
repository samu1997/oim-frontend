import { Action, createReducer, on } from '@ngrx/store';
import {
  loadInventory,
  loadInventorySuccess,
  loadInventoryFailure,
} from '../actions/inventory.actions';

interface InventoryState {
  items: any[];
  loading: boolean;
  error: any;
}

const initialInventoryState: InventoryState = {
  items: [],
  loading: false,
  error: null,
};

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
