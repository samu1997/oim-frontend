import { createSelector } from '@ngrx/store';
import { InventoryState } from '../reducers/inventory.reducer';

export const selectInventoryState = (state: any) => state.inventory;

export const selectInventoryItems = createSelector(
  selectInventoryState,
  (state: InventoryState) => {
    return state?.items;
  },
);

export const selectInventoryCategory = createSelector(
  selectInventoryState,
  (state: InventoryState) => {
    return state.category;
  },
);

export const selectInventoryLoading = createSelector(
  selectInventoryState,
  (state: InventoryState) => {
    return state?.loading;
  },
);
