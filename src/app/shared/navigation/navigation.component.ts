import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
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
export class NavigationComponent implements AfterViewInit, OnDestroy {
  currentUser$: Observable<User | null>;
  isAdmin$: Observable<boolean>;
  canManageOrders$: Observable<boolean>;
  cartItems$: Observable<CartItem[]>;
  cartItemCount$: Observable<number>;
  notifications$: Observable<AppNotification[]>;
  unreadCount$: Observable<number>;
  themeMode$: Observable<ThemeMode>;
  isMobileMenuOpen = false;

  indicatorX = 0;
  indicatorWidth = 0;
  indicatorVisible = false;
  indicatorReady = false;

  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private orderService: OrderService,
    private notificationService: NotificationService,
    private themeService: ThemeService,
    private el: ElementRef<HTMLElement>,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private readonly platformId: object,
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

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.scheduleIndicatorUpdate());

    this.currentUser$.pipe(takeUntilDestroyed()).subscribe(() => this.scheduleIndicatorUpdate());
  }

  get indicatorTransform(): string {
    return `translate3d(${this.indicatorX}px, -50%, 0)`;
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.scheduleIndicatorUpdate();

    const navLinks = this.el.nativeElement.querySelector('.nav-links');
    if (navLinks && typeof ResizeObserver !== 'undefined') {
      this.ngZone.runOutsideAngular(() => {
        this.resizeObserver = new ResizeObserver(() => {
          this.ngZone.run(() => this.scheduleIndicatorUpdate());
        });
        this.resizeObserver.observe(navLinks);
      });
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    if (this.rafId !== null && isPlatformBrowser(this.platformId)) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private scheduleIndicatorUpdate(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.updateActiveIndicator();
    });
  }

  private updateActiveIndicator(): void {
    const navLinks = this.el.nativeElement.querySelector('.nav-links') as HTMLElement | null;
    const activeBtn = navLinks?.querySelector('.nav-btn.active') as HTMLElement | null;

    if (!navLinks || !activeBtn || activeBtn.offsetWidth === 0) {
      this.indicatorVisible = false;
      this.cdr.markForCheck();
      return;
    }

    const wasVisible = this.indicatorVisible;
    this.indicatorX = activeBtn.offsetLeft;
    this.indicatorWidth = activeBtn.offsetWidth;
    this.indicatorVisible = true;

    if (!wasVisible) {
      requestAnimationFrame(() => {
        this.indicatorReady = true;
        this.cdr.markForCheck();
      });
    } else {
      this.indicatorReady = true;
    }

    this.cdr.markForCheck();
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
