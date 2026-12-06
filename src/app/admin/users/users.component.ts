import { Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User } from '../../core/models/user.model';
import { Order } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { UserService } from '../../core/services/user/user.service';
import { OrderService } from '../../core/services/order/order-service.service';

@Component({
  selector: 'app-users',
  standalone: false,
  templateUrl: './users.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  dataSource = new MatTableDataSource<User>([]);
  selectedUser: User | null = null;
  userOrders: Order[] = [];
  userOrdersLoading = false;
  updateRoleForm: FormGroup;
  isLoading = true;
  isUpdating = false;
  displayedColumns: string[] = ['name', 'email', 'role', 'department', 'createdAt', 'actions'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // Profile avatars for random assignment
  profileAvatars = [
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80',
    'https://images.unsplash.com/photo-1544724107-6d5c4caaff30',
    'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e',
    'https://images.unsplash.com/photo-1568602471122-7832951cc4c5',
  ];

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private orderService: OrderService,
    private formBuilder: FormBuilder,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {
    this.updateRoleForm = this.formBuilder.group({
      role: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadUsers(): void {
    this.isLoading = true;
    this.userService.getAllUsers().subscribe({
      next: users => {
        // Assign random profile images for visualization
        this.users = users.map(user => ({
          ...user,
          profileImage:
            user.profileImage ||
            this.profileAvatars[Math.floor(Math.random() * this.profileAvatars.length)],
        }));
        this.dataSource.data = this.users;
        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading users:', error);
        this.snackBar.open('Failed to load users', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    });
  }

  selectUser(user: User): void {
    this.selectedUser = user;
    this.updateRoleForm.patchValue({
      role: user.role,
    });
    this.loadUserOrders(user._id);
  }

  loadUserOrders(userId: string): void {
    this.userOrdersLoading = true;
    this.orderService.getAllOrders({ userId }).subscribe({
      next: orders => {
        this.userOrders = orders;
        this.userOrdersLoading = false;
      },
      error: error => {
        console.error('Error loading user orders:', error);
        this.userOrdersLoading = false;
        this.snackBar.open('Failed to load user orders', 'Close', { duration: 3000 });
      },
    });
  }

  canEditUserRole(target: User | null | undefined): boolean {
    if (!target) {
      return false;
    }
    if (target.role === 'superAdmin') {
      return this.authService.currentUser?.role === 'superAdmin';
    }
    return this.authService.isAdmin();
  }

  updateRole(): void {
    if (
      !this.selectedUser ||
      this.updateRoleForm.invalid ||
      !this.canEditUserRole(this.selectedUser)
    ) {
      return;
    }

    const newRole = this.updateRoleForm.value.role;
    this.isUpdating = true;

    this.userService.updateUserRole(this.selectedUser._id, newRole).subscribe({
      next: updatedUser => {
        // Update user in the data source
        const index = this.users.findIndex(u => u._id === updatedUser._id);
        if (index !== -1) {
          this.users[index] = {
            ...updatedUser,
            profileImage: this.users[index].profileImage,
          };
          this.dataSource.data = [...this.users]; // Trigger refresh
        }

        this.isUpdating = false;
        this.selectedUser = null; // Close the detail view
        this.snackBar.open(`User role updated to ${updatedUser.role}`, 'Close', { duration: 3000 });
      },
      error: error => {
        console.error('Error updating user role:', error);
        this.isUpdating = false;
        this.snackBar.open('Failed to update user role', 'Close', { duration: 3000 });
      },
    });
  }

  cancelUpdate(): void {
    this.selectedUser = null;
    this.userOrders = [];
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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

  getRoleClass(role: string): string {
    return `role-${role}`;
  }

  addNewUser(): void {
    this.router.navigate(['/admin/users/add']);
  }
}
