import { Component, OnInit, Optional, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CartItem, SupplyKit } from '../../core/models/order.model';
import { DepartmentQuota } from '../../core/models/user.model';
import { loadInventory } from '../../core/redux/actions/inventory.actions';
import { InventoryState } from '../../core/redux/reducers/inventory.reducer';
import { AuthService } from '../../core/services/auth/auth.service';
import { GovernanceService } from '../../core/services/governance/governance.service';
import { OrderService } from '../../core/services/order/order-service.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-cart',
  standalone: false,
  templateUrl: './cart.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './cart.component.scss',
})
export class CartComponent implements OnInit {
  cartItems$: Observable<CartItem[]>;
  cartItemsCount$: Observable<number>;
  cartTotal$: Observable<number>;
  checkoutForm: FormGroup;
  kitForm: FormGroup;
  isSubmitting = false;
  supplyKits: SupplyKit[] = [];
  departmentQuota: DepartmentQuota | null = null;
  showSaveKit = false;
  isAdmin = false;

  constructor(
    private orderService: OrderService,
    private authService: AuthService,
    private governanceService: GovernanceService,
    private formBuilder: FormBuilder,
    private router: Router,
    private snackBar: MatSnackBar,
    @Optional() private store?: Store<InventoryState>,
  ) {
    this.cartItems$ = this.orderService.cartItems$;

    this.cartItemsCount$ = this.cartItems$.pipe(
      map(items => items.reduce((count, item) => count + item.quantity, 0)),
    );

    this.cartTotal$ = this.cartItems$.pipe(map(items => items.length));

    this.checkoutForm = this.formBuilder.group({
      comments: [''],
    });

    this.kitForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(80)]],
      description: ['', [Validators.maxLength(200)]],
      scope: ['personal'],
    });
  }

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();
    this.loadSupplyKits();
    this.loadDepartmentQuota();
  }

  private loadSupplyKits(): void {
    this.orderService
      .getSupplyKits()
      .pipe(catchError(() => of([])))
      .subscribe(kits => {
        this.supplyKits = kits;
      });
  }

  private loadDepartmentQuota(): void {
    const dept = this.authService.currentUser?.department;
    if (!dept) {
      return;
    }
    this.governanceService
      .getQuotas()
      .pipe(catchError(() => of([])))
      .subscribe(quotas => {
        this.departmentQuota =
          quotas.find(q => q.department.toLowerCase() === dept.toLowerCase()) ?? null;
      });
  }

  isOverQuota(cartCount: number): boolean {
    if (!this.departmentQuota || this.departmentQuota.monthlyItemLimit <= 0) {
      return false;
    }
    const used = this.departmentQuota.usedThisMonth ?? 0;
    return used + cartCount > this.departmentQuota.monthlyItemLimit;
  }

  applyKit(kit: SupplyKit): void {
    this.orderService.applySupplyKitToCart(kit);
  }

  deleteKit(kit: SupplyKit): void {
    this.orderService.deleteSupplyKit(kit._id).subscribe({
      next: () => {
        this.supplyKits = this.supplyKits.filter(k => k._id !== kit._id);
      },
    });
  }

  saveCurrentCartAsKit(): void {
    const items = this.orderService.getCartItems();
    if (this.kitForm.invalid || items.length === 0) {
      return;
    }
    const { name, description, scope } = this.kitForm.value;
    this.orderService
      .createSupplyKit({
        name,
        description,
        scope: this.isAdmin ? scope : 'personal',
        items: items.map(i => ({
          inventoryItem: i._id,
          name: i.name,
          quantity: i.quantity,
          unit: i.unit,
        })),
      })
      .subscribe({
        next: created => {
          this.supplyKits = [created, ...this.supplyKits];
          this.kitForm.reset({ name: '', description: '', scope: 'personal' });
          this.showSaveKit = false;
        },
      });
  }

  updateQuantity(itemId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(itemId);
      return;
    }

    this.orderService.updateCartItemQuantity(itemId, quantity);
  }

  incrementQuantity(item: CartItem): void {
    this.updateQuantity(item._id, item.quantity + 1);
  }

  decrementQuantity(item: CartItem): void {
    if (item.quantity > 1) {
      this.updateQuantity(item._id, item.quantity - 1);
    } else {
      this.removeItem(item._id);
    }
  }

  removeItem(itemId: string): void {
    this.orderService.removeFromCart(itemId);
  }

  clearCart(): void {
    this.orderService.clearCart();
  }

  onSubmitOrder(): void {
    const items = this.orderService.getCartItems();
    if (items.length === 0) {
      this.snackBar.open('Your cart is empty', 'Close', { duration: 3000 });
      return;
    }
    if (items.length > 50) {
      this.snackBar.open('Order cannot exceed 50 items', 'Close', { duration: 3000 });
      return;
    }

    this.isSubmitting = true;
    const comments = this.checkoutForm.value?.comments;

    this.orderService.submitOrder(items, comments).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.store?.dispatch(loadInventory({ filter: { page: 1, limit: 50 } }));
        this.snackBar.open('Order submitted successfully', 'Close', { duration: 3000 });
        this.router.navigate(['/dashboard/orders']);
      },
      error: error => {
        console.error('Order submission error:', error);
        this.isSubmitting = false;
        this.snackBar.open('Failed to submit order', 'Close', { duration: 3000 });
      },
    });
  }

  continueShopping(): void {
    this.router.navigate(['/inventory']);
  }
}
