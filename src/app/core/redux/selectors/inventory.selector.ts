import { createSelector } from '@ngrx/store';

export const selectInventoryState = (state: any) => state.inventory;

export const selectInventoryItems = createSelector(selectInventoryState, (state: any) => {
  return state?.items;
});

export const selectInventoryLoading = createSelector(selectInventoryState, (state: any) => {
  return state?.loading;
});
