export interface InventoryState {
  items: any[];
  loading: boolean;
  error: any;
}

export const initialInventoryState: InventoryState = {
  items: [],
  loading: false,
  error: null,
};
