import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { OrderService } from '../core/services/order/order-service.service';
import { InventoryService } from '../core/services/inventory/inventory.service';
import { AuthService } from '../core/services/auth/auth.service';

import { Order } from '../core/models/order.model';
import { InventoryItem } from '../core/models/inventory.model';
import { User } from '../core/models/user.model';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  recentOrders: Order[] = [];
  lowStockItems: InventoryItem[] = [];
  orderStatusCounts: { [key: string]: number } = {
    pending: 0,
    approved: 0,
    rejected: 0,
    delivered: 0,
  };
  isLoading = false;
  currentUser: User | null = null;
  isAdmin = false;
  totalOrdersCount = 0;
  totalInventoryCount = 0;

  // Workspace images
  workspaceImages = [
    'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5',
    'https://images.unsplash.com/photo-1497366811353-6870744d04b2',
    'https://images.unsplash.com/photo-1497215728101-856f4ea42174',
  ];

  // Random workspace image
  featuredWorkspaceImage = '';

  constructor(
    private orderService: OrderService,
    private inventoryService: InventoryService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.featuredWorkspaceImage =
      this.workspaceImages[Math.floor(Math.random() * this.workspaceImages.length)];

    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isAdmin = user?.role === 'admin' || user?.role === 'superAdmin';
      this.loadDashboardData();
    });
  }

  loadDashboardData(): void {
    this.isLoading = true;

    // Get recent orders (for admin: all orders, for employee: only their orders)
    if (this.isAdmin) {
      this.orderService.getAllOrders().subscribe({
        next: orders => {
          this.processOrders(orders);
          this.isLoading = false;
        },
        error: error => {
          console.error('Error fetching orders:', error);
          this.isLoading = false;
        },
      });
    } else {
      this.orderService.getUserOrders().subscribe({
        next: orders => {
          this.processOrders(orders);
          this.isLoading = false;
        },
        error: error => {
          console.error('Error fetching orders:', error);
          this.isLoading = false;
        },
      });
    }

    // Get inventory items with low stock
    this.inventoryService.getInventoryItems({ status: 'low' }).subscribe({
      next: items => {
        this.lowStockItems = items.slice(0, 5);
        this.totalInventoryCount = items.length;
      },
      error: error => {
        console.error('Error fetching inventory:', error);
      },
    });
  }

  processOrders(orders: Order[]): void {
    // Get most recent orders
    this.recentOrders = orders
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    this.totalOrdersCount = orders.length;

    // Count orders by status
    this.orderStatusCounts = {
      pending: 0,
      approved: 0,
      rejected: 0,
      delivered: 0,
    };

    orders.forEach(order => {
      if (this.orderStatusCounts[order.status] !== undefined) {
        this.orderStatusCounts[order.status]++;
      }
    });
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  goToOrderDetails(orderId: string): void {
    if (!orderId) return;
    this.router.navigate([`dashboard/orders`], { queryParams: { orderId } });
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString();
  }
}
