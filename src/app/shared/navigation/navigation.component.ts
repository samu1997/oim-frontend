import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../../core/models/user.model';
import { CartItem } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { OrderService } from '../../core/services/order/order-service.service';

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
  cartItems$: Observable<CartItem[]>;
  cartItemCount$: Observable<number>;
  isMobileMenuOpen = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private orderService: OrderService,
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.isAdmin$ = this.currentUser$.pipe(
      map((user: any) => user?.role === 'admin' || user?.role === 'superAdmin'),
    );
    this.cartItems$ = this.orderService.cartItems$;
    this.cartItemCount$ = this.cartItems$.pipe(
      map((items: any) => items.reduce((count: any, item: any) => count + item.quantity, 0)),
    );
  }

  navigateToPage(id: string) {
    this.router.navigate([id], { relativeTo: this.route });
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  logout(): void {
    this.authService.logout();
  }
}
