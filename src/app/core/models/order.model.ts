export interface OrderItem {
  inventoryItem: string; // ID of the inventory item
  name: string;
  quantity: number;
  unit: string;
}

export interface Order {
  _id: string;
  userId: string;
  userName: string;
  items: OrderItem[];
  totalItems: number;
  status: 'pending' | 'approved' | 'rejected' | 'delivered';
  comments?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderFilter {
  status?: 'pending' | 'approved' | 'rejected' | 'delivered';
  startDate?: Date;
  endDate?: Date;
  userId?: string;
  page?: number;
  limit?: number;
}

export interface CartItem extends OrderItem {
  _id: string; // ID of the inventory item
  description: string;
  image?: string;
}
