import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import {
  AnalyticsService,
  DashboardAnalytics,
  MonthlyTrendPoint,
} from '../core/services/analytics/analytics.service';
import { OrderService } from '../core/services/order/order-service.service';
import { InventoryService } from '../core/services/inventory/inventory.service';
import { AuthService } from '../core/services/auth/auth.service';

import { Order } from '../core/models/order.model';
import { InventoryItem } from '../core/models/inventory.model';
import { User, UserRole } from '../core/models/user.model';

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
  analytics: DashboardAnalytics | null = null;
  isLoading = false;
  currentUser: User | null = null;
  userRole: UserRole = 'employee';
  isAdmin = false;
  isManager = false;
  isWarehouse = false;
  totalOrdersCount = 0;
  totalInventoryCount = 0;

  constructor(
    private orderService: OrderService,
    private inventoryService: InventoryService,
    private analyticsService: AnalyticsService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.userRole = user?.role ?? 'employee';
      this.isAdmin = user?.role === 'admin' || user?.role === 'superAdmin';
      this.isManager = user?.role === 'manager';
      this.isWarehouse = user?.role === 'warehouse';
      this.loadDashboardData();
    });
  }

  loadDashboardData(): void {
    this.isLoading = true;

    this.analyticsService
      .getDashboardAnalytics()
      .pipe(catchError(() => of(null)))
      .subscribe(data => {
        this.analytics = data;
        if (data?.lowStockItems?.length) {
          this.lowStockItems = data.lowStockItems.slice(0, 5);
        }
      });

    const ordersObs =
      this.isAdmin || this.isManager || this.isWarehouse
        ? this.orderService.getAllOrders()
        : this.orderService.getUserOrders();

    ordersObs.subscribe({
      next: orders => {
        this.processOrders(orders);
        this.isLoading = false;
      },
      error: error => {
        console.error('Error fetching orders:', error);
        this.isLoading = false;
      },
    });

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
    this.recentOrders = [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    this.totalOrdersCount = orders.length;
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

  get trendPoints(): MonthlyTrendPoint[] {
    if (this.isManager && this.analytics?.deptMonthlyTrend?.length) {
      return this.analytics.deptMonthlyTrend;
    }
    return this.analytics?.monthlyOrderTrend ?? [];
  }

  trendBarHeight(point: MonthlyTrendPoint, maxVal: number): number {
    if (maxVal <= 0) return 0;
    return Math.max(4, Math.round((point.items / maxVal) * 100));
  }

  get maxTrendItems(): number {
    return this.trendPoints.reduce((max, p) => Math.max(max, p.items), 0);
  }

  quotaPercent(used: number | undefined, limit: number | undefined): number {
    if (!limit || limit <= 0) return 0;
    return Math.min(100, Math.round(((used ?? 0) / limit) * 100));
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  goToOrderDetails(orderId: string): void {
    if (!orderId) return;
    this.router.navigate(['dashboard/orders'], { queryParams: { orderId } });
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString();
  }
}
