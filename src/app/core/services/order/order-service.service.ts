import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { MatSnackBar } from '@angular/material/snack-bar';

import { Order, OrderFilter, CartItem } from '../../models/order.model';
import { localStorageService } from '../common/localstorage';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private ordersUrl = `${environment.apiUrl}/orders`;

  // Cart management
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  cartItems$ = this.cartItemsSubject.asObservable();

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
    public localStorageService: localStorageService,
  ) {
    // Initialize cart items from localStorage if available
    const savedCart = this.localStorageService.getCustomToken('cart');
    if (savedCart) {
      this.cartItemsSubject.next(JSON.parse(savedCart));
    }
  }

  // Cart methods
  getCartItems(): CartItem[] {
    return this.cartItemsSubject.value;
  }

  addToCart(item: CartItem): void {
    const currentItems = this.cartItemsSubject.value;
    const existingItemIndex = currentItems.findIndex(i => i._id === item._id);

    if (existingItemIndex > -1) {
      // Item already in cart, update quantity
      currentItems[existingItemIndex].quantity += item.quantity;
      this.snackBar.open('Updated quantity in cart', 'Close', { duration: 2000 });
    } else {
      // Add new item to cart
      currentItems.push(item);
      this.snackBar.open('Item added to cart', 'Close', { duration: 2000 });
    }

    this.cartItemsSubject.next(currentItems);
    this.saveCartToLocalStorage();
  }

  updateCartItemQuantity(itemId: string, quantity: number): void {
    const currentItems = this.cartItemsSubject.value;
    const itemIndex = currentItems.findIndex(i => i._id === itemId);

    if (itemIndex > -1) {
      currentItems[itemIndex].quantity = quantity;
      this.cartItemsSubject.next(currentItems);
      this.saveCartToLocalStorage();
      this.snackBar.open('Cart updated', 'Close', { duration: 2000 });
    }
  }

  removeFromCart(itemId: string): void {
    const currentItems = this.cartItemsSubject.value;
    const updatedItems = currentItems.filter(item => item._id !== itemId);
    this.cartItemsSubject.next(updatedItems);
    this.saveCartToLocalStorage();
    this.snackBar.open('Item removed from cart', 'Close', { duration: 2000 });
  }

  clearCart(): void {
    this.cartItemsSubject.next([]);
    this.localStorageService.removeCustomToken('cart');
    this.snackBar.open('Cart cleared', 'Close', { duration: 2000 });
  }

  // Order methods
  getUserOrders(filter?: OrderFilter): Observable<Order[]> {
    let params = new HttpParams();

    if (filter) {
      if (filter.status) {
        params = params.set('status', filter.status);
      }
      if (filter.startDate) {
        params = params.set('startDate', filter.startDate.toISOString());
      }
      if (filter.endDate) {
        params = params.set('endDate', filter.endDate.toISOString());
      }
    }

    return this.http.get<Order[]>(`${this.ordersUrl}/my-orders`, { params });
  }

  getAllOrders(filter?: OrderFilter): Observable<Order[]> {
    let params = new HttpParams();

    if (filter) {
      if (filter.status) {
        params = params.set('status', filter.status);
      }
      if (filter.startDate) {
        params = params.set('startDate', filter.startDate.toISOString());
      }
      if (filter.endDate) {
        params = params.set('endDate', filter.endDate.toISOString());
      }
      if (filter.userId) {
        params = params.set('userId', filter.userId);
      }
    }

    return this.http.get<Order[]>(this.ordersUrl, { params });
  }

  getOrderById(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.ordersUrl}/${id}`);
  }

  submitOrder(items: CartItem[]): Observable<Order> {
    // Transform cart items to order items
    const orderItems = items.map(item => ({
      inventoryItem: item._id,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
    }));

    return this.http.post<Order>(this.ordersUrl, { items: orderItems }).pipe(
      tap(response => {
        // Clear cart after successful order
        this.clearCart();
        this.snackBar.open('Order submitted successfully', 'Close', { duration: 3000 });
      }),
    );
  }

  updateOrderStatus(orderId: string, status: string, comments?: string): Observable<Order> {
    return this.http.put<Order>(`${this.ordersUrl}/${orderId}/status`, { status, comments }).pipe(
      tap(response => {
        this.snackBar.open(`Order ${status} successfully`, 'Close', { duration: 3000 });
      }),
    );
  }

  private saveCartToLocalStorage(): void {
    this.localStorageService.setCustomToken('cart', JSON.stringify(this.cartItemsSubject.value));
  }
}
