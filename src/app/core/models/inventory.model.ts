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
  status: 'available' | 'low' | 'out_of_stock';
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryFilter {
  search?: string;
  category?: string;
  status?: 'available' | 'low' | 'out_of_stock';
  page?: number;
  limit?: number;
}
