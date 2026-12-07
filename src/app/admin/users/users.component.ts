import { Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User, UserRole } from '../../core/models/user.model';
import { Order } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { UserService } from '../../core/services/user/user.service';
import { OrderService } from '../../core/services/order/order-service.service';

const ALL_ROLES: readonly UserRole[] = ['employee', 'manager', 'warehouse', 'admin', 'superAdmin'];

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
  selectedUserIds = new Set<string>();
  userOrders: Order[] = [];
  userOrdersLoading = false;
  updateRoleForm: FormGroup;
  inviteForm: FormGroup;
  bulkRole: UserRole = 'employee';
  roleFilter: UserRole | '' = '';
  searchText = '';
  includeInactive = false;
  showInvitePanel = false;
  isLoading = true;
  isUpdating = false;
  isInviting = false;

  readonly allRoles = ALL_ROLES;
  roleCounts: Record<UserRole, number> = {
    employee: 0,
    manager: 0,
    warehouse: 0,
    admin: 0,
    superAdmin: 0,
  };

  displayedColumns: string[] = [
    'select',
    'name',
    'email',
    'role',
    'department',
    'status',
    'createdAt',
    'actions',
  ];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private orderService: OrderService,
    private formBuilder: FormBuilder,
    private snackBar: MatSnackBar,
  ) {
    this.updateRoleForm = this.formBuilder.group({
      role: ['', Validators.required],
    });
    this.inviteForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['employee', Validators.required],
      department: ['', [Validators.required, Validators.maxLength(80)]],
    });
  }

  ngOnInit(): void {
    this.dataSource.filterPredicate = (user: User, rawFilter: string): boolean => {
      const term = rawFilter.trim().toLowerCase();
      const matchesText =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.department ?? '').toLowerCase().includes(term);
      const matchesRole = !this.roleFilter || user.role === this.roleFilter;
      const matchesActive = this.includeInactive || user.isActive !== false;
      return matchesText && matchesRole && matchesActive;
    };
    this.loadUsers();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  get assignableRoles(): UserRole[] {
    if (this.authService.currentUser?.role === 'superAdmin') {
      return [...ALL_ROLES];
    }
    return ALL_ROLES.filter(role => role !== 'superAdmin');
  }

  loadUsers(): void {
    this.isLoading = true;
    this.userService.getAllUsers({ includeInactive: this.includeInactive }).subscribe({
      next: users => {
        this.users = users;
        this.recomputeRoleCounts();
        this.dataSource.data = this.users;
        this.refreshTableFilter();
        this.selectedUserIds.clear();
        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading users:', error);
        this.snackBar.open('Failed to load users', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    });
  }

  private recomputeRoleCounts(): void {
    const counts: Record<UserRole, number> = {
      employee: 0,
      manager: 0,
      warehouse: 0,
      admin: 0,
      superAdmin: 0,
    };
    for (const user of this.users) {
      if (user.isActive !== false && user.role in counts) {
        counts[user.role] += 1;
      }
    }
    this.roleCounts = counts;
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
    if (target._id === this.authService.currentUser?._id) {
      return false;
    }
    if (target.role === 'superAdmin') {
      return this.authService.currentUser?.role === 'superAdmin';
    }
    return this.authService.isAdmin();
  }

  toggleUserSelection(user: User): void {
    if (!this.canEditUserRole(user)) {
      return;
    }
    if (this.selectedUserIds.has(user._id)) {
      this.selectedUserIds.delete(user._id);
    } else {
      this.selectedUserIds.add(user._id);
    }
  }

  toggleSelectAllEditable(): void {
    const editable = this.dataSource.filteredData.filter(u => this.canEditUserRole(u));
    const allSelected = editable.length > 0 && editable.every(u => this.selectedUserIds.has(u._id));
    if (allSelected) {
      editable.forEach(u => this.selectedUserIds.delete(u._id));
    } else {
      editable.forEach(u => this.selectedUserIds.add(u._id));
    }
  }

  isAllEditableSelected(): boolean {
    const editable = this.dataSource.filteredData.filter(u => this.canEditUserRole(u));
    return editable.length > 0 && editable.every(u => this.selectedUserIds.has(u._id));
  }

  applyBulkRoleUpdate(): void {
    const ids = Array.from(this.selectedUserIds);
    if (ids.length === 0) {
      return;
    }
    this.isUpdating = true;
    this.userService.bulkUpdateRoles(ids, this.bulkRole).subscribe({
      next: result => {
        const updatedMap = new Map(result.updated.map(u => [u._id, u]));
        this.users = this.users.map(u => updatedMap.get(u._id) ?? u);
        this.recomputeRoleCounts();
        this.dataSource.data = [...this.users];
        this.selectedUserIds.clear();
        this.isUpdating = false;
      },
      error: () => {
        this.isUpdating = false;
        this.snackBar.open('Bulk role update failed', 'Close', { duration: 3000 });
      },
    });
  }

  updateRole(): void {
    if (
      !this.selectedUser ||
      this.updateRoleForm.invalid ||
      !this.canEditUserRole(this.selectedUser)
    ) {
      return;
    }

    const newRole = this.updateRoleForm.value.role as UserRole;
    this.isUpdating = true;

    this.userService.updateUserRole(this.selectedUser._id, newRole).subscribe({
      next: updatedUser => {
        const index = this.users.findIndex(u => u._id === updatedUser._id);
        if (index !== -1) {
          this.users[index] = {
            ...this.users[index],
            ...updatedUser,
          };
          this.recomputeRoleCounts();
          this.dataSource.data = [...this.users];
        }

        this.isUpdating = false;
        this.selectedUser = null;
      },
      error: error => {
        console.error('Error updating user role:', error);
        this.isUpdating = false;
        this.snackBar.open('Failed to update user role', 'Close', { duration: 3000 });
      },
    });
  }

  toggleUserActive(user: User): void {
    if (!this.canEditUserRole(user)) {
      return;
    }
    const nextActive = user.isActive === false;
    this.isUpdating = true;
    this.userService.setUserStatus(user._id, nextActive).subscribe({
      next: updatedUser => {
        this.users = this.users.map(u =>
          u._id === updatedUser._id ? { ...u, ...updatedUser } : u,
        );
        if (this.selectedUser?._id === updatedUser._id) {
          this.selectedUser = { ...this.selectedUser, ...updatedUser };
        }
        this.recomputeRoleCounts();
        this.dataSource.data = [...this.users];
        this.refreshTableFilter();
        this.isUpdating = false;
      },
      error: () => {
        this.isUpdating = false;
        this.snackBar.open('Failed to update user status', 'Close', { duration: 3000 });
      },
    });
  }

  submitInvite(): void {
    if (this.inviteForm.invalid) {
      return;
    }
    this.isInviting = true;
    this.userService.inviteUser(this.inviteForm.value).subscribe({
      next: created => {
        this.users = [created, ...this.users];
        this.recomputeRoleCounts();
        this.dataSource.data = [...this.users];
        this.refreshTableFilter();
        this.inviteForm.reset({ role: 'employee' });
        this.showInvitePanel = false;
        this.isInviting = false;
      },
      error: () => {
        this.isInviting = false;
        this.snackBar.open('Failed to invite user', 'Close', { duration: 3000 });
      },
    });
  }

  cancelUpdate(): void {
    this.selectedUser = null;
    this.userOrders = [];
  }

  applyFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.refreshTableFilter();
  }

  onRoleFilterChange(role: UserRole | ''): void {
    this.roleFilter = role;
    this.refreshTableFilter();
  }

  onIncludeInactiveChange(checked: boolean): void {
    this.includeInactive = checked;
    this.loadUsers();
  }

  private refreshTableFilter(): void {
    // MatTableDataSource only runs filterPredicate when filter is non-empty
    this.dataSource.filter = this.searchText.trim() || ' ';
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

  toggleInvitePanel(): void {
    this.showInvitePanel = !this.showInvitePanel;
  }
}
