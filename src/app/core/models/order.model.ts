export interface OrderItem {
  inventoryItem: string; // ID of the inventory item
  name: string;
  quantity: number;
  unit: string;
}

export interface QuotaContext {
  limit: number;
  usedBefore: number;
  usedAfter: number;
}

export interface Order {
  _id: string;
  userId: string;
  userName: string;
  department?: string;
  items: OrderItem[];
  totalItems: number;
  status: 'pending' | 'approved' | 'rejected' | 'delivered';
  comments?: string;
  quotaExceeded?: boolean;
  quotaContext?: QuotaContext;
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

export interface BulkOrderStatusResult {
  updated: Order[];
  skipped: Array<{ id: string; reason: string }>;
}

export interface SupplyKit {
  _id: string;
  name: string;
  description?: string;
  scope: 'org' | 'personal';
  ownerId?: string;
  items: OrderItem[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateSupplyKitPayload {
  name: string;
  description?: string;
  scope: 'org' | 'personal';
  items: OrderItem[];
}

export interface AppNotification {
  _id: string;
  userId: string;
  type: 'order_status' | 'pending_approval' | 'quota_warning' | 'low_stock';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}
