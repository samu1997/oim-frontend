import { Component, OnInit, Optional, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';

import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';

import { loadInventory } from '../../core/redux/actions/inventory.actions';
import { InventoryState } from '../../core/redux/reducers/inventory.reducer';
import { OrderService } from '../../core/services/order/order-service.service';
import { UserService } from '../../core/services/user/user.service';

import { Order, OrderFilter } from '../../core/models/order.model';
import { User } from '../../core/models/user.model';

const ORDER_TRANSITIONS: Record<Order['status'], readonly Order['status'][]> = {
  pending: ['approved', 'rejected'],
  approved: ['delivered', 'rejected'],
  rejected: [],
  delivered: [],
};

@Component({
  selector: 'app-orders',
  standalone: false,
  templateUrl: './orders.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './orders.component.scss',
})
export class OrdersComponent implements OnInit {
  orders: Order[] = [];
  users: User[] = [];
  dataSource = new MatTableDataSource<Order>([]);
  filterForm: FormGroup;
  updateForm: FormGroup;
  selectedOrder: Order | null = null;
  isLoading = true;
  isUpdating = false;
  page = 1;
  limit = 50;
  displayedColumns: string[] = ['id', 'date', 'user', 'items', 'status', 'actions'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private orderService: OrderService,
    private userService: UserService,
    private formBuilder: FormBuilder,
    private snackBar: MatSnackBar,
    @Optional() private store?: Store<InventoryState>,
  ) {
    this.filterForm = this.formBuilder.group({
      status: [''],
      startDate: [''],
      endDate: [''],
      userId: [''],
    });

    this.updateForm = this.formBuilder.group({
      status: ['', Validators.required],
      comments: [''],
    });
  }

  ngOnInit(): void {
    this.loadOrders();
    this.loadUsers();

    // Subscribe to filter form changes
    this.filterForm.valueChanges.subscribe(filters => {
      if (this.isFormValid(filters)) {
        this.page = 1;
        this.applyFilter(filters);
      }
    });
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadOrders(): void {
    this.isLoading = true;
    this.orderService.getAllOrders({ page: this.page, limit: this.limit }).subscribe({
      next: orders => {
        this.orders = orders;
        this.dataSource.data = this.orders;
        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading orders:', error);
        this.snackBar.open('Failed to load orders', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    });
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: users => {
        this.users = users;
      },
      error: error => {
        console.error('Error loading users:', error);
      },
    });
  }

  applyFilter(filterValue: OrderFilter): void {
    this.isLoading = true;

    this.orderService
      .getAllOrders({ ...filterValue, page: this.page, limit: this.limit })
      .subscribe({
        next: orders => {
          this.orders = orders;
          this.dataSource.data = this.orders;
          this.isLoading = false;
        },
        error: error => {
          console.error('Error filtering orders:', error);
          this.isLoading = false;
        },
      });
  }

  clearFilters(): void {
    this.page = 1;
    this.filterForm.reset({
      status: '',
      startDate: '',
      endDate: '',
      userId: '',
    });
    this.loadOrders();
  }

  prevPage(): void {
    if (this.page <= 1) {
      return;
    }
    this.page -= 1;
    this.applyFilter(this.filterForm.value);
  }

  nextPage(): void {
    this.page += 1;
    this.applyFilter(this.filterForm.value);
  }

  getAllowedTransitions(status: Order['status']): readonly Order['status'][] {
    return ORDER_TRANSITIONS[status] ?? [];
  }

  isFormValid(filters: OrderFilter): boolean {
    // Check if both dates are either present or absent
    if ((filters.startDate && !filters.endDate) || (!filters.startDate && filters.endDate)) {
      this.snackBar.open('Please provide both start and end dates', 'Close', { duration: 3000 });
      return false;
    }

    // If both dates are present, check if start date is before end date
    if (
      filters.startDate &&
      filters.endDate &&
      new Date(filters.startDate) > new Date(filters.endDate)
    ) {
      this.snackBar.open('Start date must be before end date', 'Close', { duration: 3000 });
      return false;
    }

    return true;
  }

  selectOrder(order: Order): void {
    this.selectedOrder = order;
    const allowed = this.getAllowedTransitions(order.status);
    this.updateForm.patchValue({
      status: allowed[0] ?? '',
      comments: order.comments || '',
    });
  }

  updateOrderStatus(): void {
    if (!this.selectedOrder || this.updateForm.invalid) {
      return;
    }

    const formValues = this.updateForm.value;
    if (!this.getAllowedTransitions(this.selectedOrder.status).includes(formValues.status)) {
      return;
    }

    this.isUpdating = true;

    this.orderService
      .updateOrderStatus(this.selectedOrder._id, formValues.status, formValues.comments)
      .subscribe({
        next: updatedOrder => {
          // Update order in the data source
          const index = this.orders.findIndex(o => o._id === updatedOrder._id);
          if (index !== -1) {
            this.orders[index] = updatedOrder;
            this.dataSource.data = [...this.orders]; // Trigger refresh
          }

          if (updatedOrder.status === 'rejected') {
            this.store?.dispatch(loadInventory({ filter: { page: 1, limit: 50 } }));
          }

          this.isUpdating = false;
          this.selectedOrder = null; // Close the detail view
          this.snackBar.open(`Order status updated to ${updatedOrder.status}`, 'Close', {
            duration: 3000,
          });
        },
        error: error => {
          console.error('Error updating order status:', error);
          this.isUpdating = false;
          this.snackBar.open('Failed to update order status', 'Close', { duration: 3000 });
        },
      });
  }

  cancelUpdate(): void {
    this.selectedOrder = null;
  }

  getUserName(userId: string): string {
    const user = this.users.find(u => u._id === userId);
    return user ? user.name : 'Unknown User';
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

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatTime(date: Date): string {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
