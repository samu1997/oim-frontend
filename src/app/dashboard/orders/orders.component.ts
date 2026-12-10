import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

import { OrderService } from '../../core/services/order/order-service.service';
import { AuthService } from '../../core/services/auth/auth.service';
import { Order } from '../../core/models/order.model';

@Component({
  selector: 'app-orders',
  standalone: false,
  templateUrl: './orders.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './orders.component.scss',
})
export class OrdersComponent {
  orders: Order[] = [];
  selectedOrder: Order | null = null;
  isLoading = true;
  isAdmin = false;
  page = 1;
  limit = 50;

  // Status tracking
  statusSteps = [
    {
      value: 'pending',
      label: 'Pending',
      icon: 'pending',
      description: 'Order is awaiting approval',
    },
    {
      value: 'approved',
      label: 'Approved',
      icon: 'thumb_up',
      description: 'Order has been approved and is being processed',
    },
    {
      value: 'rejected',
      label: 'Rejected',
      icon: 'thumb_down',
      description: 'Order has been rejected',
    },
    {
      value: 'delivered',
      label: 'Delivered',
      icon: 'local_shipping',
      description: 'Order has been delivered',
    },
  ];

  constructor(
    private orderService: OrderService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();

    // Check if an orderId was passed in the URL
    this.route.queryParams.subscribe(params => {
      const orderId = params['orderId'];
      if (orderId) {
        this.loadSingleOrder(orderId);
      } else {
        this.loadOrders();
      }
    });
  }

  loadOrders(): void {
    this.isLoading = true;
    this.orderService.getUserOrders({ page: this.page, limit: this.limit }).subscribe({
      next: orders => {
        this.orders = orders;

        // Automatically select the most recent order if none is selected
        if (this.orders.length > 0 && !this.selectedOrder) {
          this.selectedOrder = this.orders[0];
        }

        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading orders:', error);
        this.snackBar.open('Failed to load orders', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    });
  }

  prevPage(): void {
    if (this.page <= 1) {
      return;
    }
    this.page -= 1;
    this.loadOrders();
  }

  nextPage(): void {
    this.page += 1;
    this.loadOrders();
  }

  loadSingleOrder(orderId: string): void {
    this.isLoading = true;
    this.orderService.getOrderById(orderId).subscribe({
      next: order => {
        this.selectedOrder = order;
        this.orders = [order]; // Ensure the order list has at least this order
        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading order:', error);
        this.snackBar.open('Failed to load order details', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.loadOrders(); // Fall back to loading all orders
      },
    });
  }

  selectOrder(order: Order): void {
    this.selectedOrder = order;
  }

  getStatusIndex(status: string): number {
    return this.visibleStatusSteps.findIndex(step => step.value === status);
  }

  get visibleStatusSteps() {
    if (this.selectedOrder?.status === 'rejected') {
      return this.statusSteps.filter(step => step.value === 'pending' || step.value === 'rejected');
    }
    return this.statusSteps.filter(step => step.value !== 'rejected');
  }

  get activeStepIndex(): number {
    if (!this.selectedOrder) {
      return 0;
    }
    const index = this.getStatusIndex(this.selectedOrder.status);
    return index >= 0 ? index : 0;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'pending':
        return 'status-pending';
      case 'approved':
        return 'status-approved';
      case 'rejected':
        return 'status-rejected';
      case 'delivered':
        return 'status-delivered';
      default:
        return '';
    }
  }

  isStepComplete(step: string): boolean {
    if (!this.selectedOrder) return false;

    const orderStatusIndex = this.getStatusIndex(this.selectedOrder.status);
    const stepIndex = this.getStatusIndex(step);

    // Special case for rejected status
    if (this.selectedOrder.status === 'rejected') {
      return step === 'pending' || step === 'rejected';
    }

    return stepIndex <= orderStatusIndex;
  }

  orderAgain(order: Order): void {
    this.orderService.reorderToCart(order);
    this.router.navigate(['/dashboard/cart']);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
