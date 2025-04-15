import { Action, createReducer, on } from '@ngrx/store';
import {
  loadInventory,
  loadInventorySuccess,
  loadInventoryFailure,
  loadCategory,
  loadCategorySuccess,
  loadCategoryFailure,
} from '../actions/inventory.actions';

export interface InventoryState {
  items: any[];
  category: string[];
  loading: boolean;
  error: any;
}

const initialInventoryState: InventoryState = {
  items: [],
  category: [],
  loading: false,
  error: null,
};

const itemImages = [
  'https://images.unsplash.com/photo-1487017159836-4e23ece2e4cf',
  'https://images.unsplash.com/photo-1517048676732-d65bc937f952',
  'https://images.unsplash.com/photo-1431540015161-0bf868a2d407',
  'https://images.unsplash.com/photo-1497215728101-856f4ea42174',
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72',
  'https://images.unsplash.com/photo-1497366811353-6870744d04b2',
];

const _inventoryReducer = createReducer(
  initialInventoryState,
  on(loadInventory, state => ({ ...state, loading: true })),
  on(loadInventorySuccess, (state, { items }) => {
    // Assign random images for visualization
    const temp_items = items?.map(item => ({
      ...item,
      image: item.image || itemImages[Math.floor(Math.random() * itemImages.length)],
    }));
    return {
      ...state,
      items: temp_items,
      loading: false,
    };
  }),
  on(loadInventoryFailure, (state, { error }) => ({
    ...state,
    error,
    loading: false,
  })),
  on(loadCategory, state => ({ ...state, loading: true })),
  on(loadCategorySuccess, (state, { category }) => ({
    ...state,
    category,
    loading: false,
  })),
  on(loadCategoryFailure, (state, { error }) => ({
    ...state,
    error,
    loading: false,
  })),
);

export function inventoryReducer(state: InventoryState | undefined, action: Action<string>) {
  return _inventoryReducer(state, action);
}
