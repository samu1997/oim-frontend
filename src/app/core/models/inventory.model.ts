export interface InventoryItem {
  _id: string;
  name: string;
  description: string;
  category: string;
  quantity: number;
  availableQuantity: number;
  unit: string;
  image?: string;
  location?: string;
  lowStockThreshold?: number;
  status: 'available' | 'low' | 'out_of_stock';
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryFilter {
  search?: string;
  category?: string;
  status?: 'available' | 'low' | 'out_of_stock';
  location?: string;
  page?: number;
  limit?: number;
}

export type StockAdjustmentReason = 'restock' | 'damaged' | 'returned' | 'correction';

export interface StockAdjustmentPayload {
  delta: number;
  reason: StockAdjustmentReason;
  note?: string;
}

export interface StockAdjustment {
  _id: string;
  itemId: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: StockAdjustmentReason;
  note?: string;
  actorId: string;
  actorName: string;
  createdAt: Date;
}
