import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CartItem } from '../../core/models/order.model';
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
  isSubmitting = false;

  constructor(
    private orderService: OrderService,
    private formBuilder: FormBuilder,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {
    this.cartItems$ = this.orderService.cartItems$;

    this.cartItemsCount$ = this.cartItems$.pipe(
      map(items => items.reduce((count, item) => count + item.quantity, 0)),
    );

    this.cartTotal$ = this.cartItems$.pipe(
      map(items => items.length), // Since we don't have price, just count unique items
    );

    this.checkoutForm = this.formBuilder.group({
      comments: [''],
    });
  }

  ngOnInit(): void {}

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
    // Check if cart is empty
    if (this.orderService.getCartItems().length === 0) {
      this.snackBar.open('Your cart is empty', 'Close', { duration: 3000 });
      return;
    }

    this.isSubmitting = true;

    this.orderService.submitOrder(this.orderService.getCartItems()).subscribe({
      next: response => {
        this.isSubmitting = false;
        this.snackBar.open('Order submitted successfully', 'Close', { duration: 3000 });
        this.router.navigate(['/dashboard/orders']);
      },
      error: error => {
        this.isSubmitting = false;
        console.error('Error submitting order:', error);
        this.snackBar.open(
          error.error?.message || 'Failed to submit order. Please try again.',
          'Close',
          { duration: 5000 },
        );
      },
    });
  }

  continueShopping(): void {
    this.router.navigate(['/inventory']);
  }
}
