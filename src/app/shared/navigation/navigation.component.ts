import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../../core/models/user.model';
import { AppNotification, CartItem } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { NotificationService } from '../../core/services/notification/notification.service';
import { OrderService } from '../../core/services/order/order-service.service';
import { ThemeMode, ThemeService } from '../../core/services/theme/theme.service';

@Component({
  selector: 'app-navigation',
  standalone: false,
  templateUrl: './navigation.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navigation.component.scss',
})
export class NavigationComponent {
  currentUser$: Observable<User | null>;
  isAdmin$: Observable<boolean>;
  canManageOrders$: Observable<boolean>;
  cartItems$: Observable<CartItem[]>;
  cartItemCount$: Observable<number>;
  notifications$: Observable<AppNotification[]>;
  unreadCount$: Observable<number>;
  themeMode$: Observable<ThemeMode>;
  isMobileMenuOpen = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private orderService: OrderService,
    private notificationService: NotificationService,
    private themeService: ThemeService,
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.isAdmin$ = this.currentUser$.pipe(
      map((user: User | null) => user?.role === 'admin' || user?.role === 'superAdmin'),
    );
    this.canManageOrders$ = this.currentUser$.pipe(
      map(
        (user: User | null) =>
          !!user && ['admin', 'superAdmin', 'manager', 'warehouse'].includes(user.role),
      ),
    );
    this.cartItems$ = this.orderService.cartItems$;
    this.cartItemCount$ = this.cartItems$.pipe(
      map((items: CartItem[]) => items.reduce((count, item) => count + item.quantity, 0)),
    );
    this.notifications$ = this.notificationService.notifications$;
    this.unreadCount$ = this.notificationService.unreadCount$;
    this.themeMode$ = this.themeService.mode$;
  }

  navigateToPage(id: string): void {
    this.router.navigate([id], { relativeTo: this.route });
  }

  isRouteActive(path: string): boolean {
    const current = this.router.url.split('?')[0];
    if (path === '/dashboard') {
      return current === '/dashboard' || current === '/';
    }
    return current === path || current.startsWith(`${path}/`);
  }

  openNotification(notification: AppNotification): void {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification._id).subscribe();
    }
    if (notification.link) {
      this.router.navigateByUrl(notification.link);
    }
  }

  markAllNotificationsRead(): void {
    this.notificationService.markAllRead().subscribe();
  }

  toggleTheme(): void {
    this.themeService.toggleMode();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  logout(): void {
    this.authService.logout();
  }
}
