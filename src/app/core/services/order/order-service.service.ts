import { Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap } from 'rxjs/operators';

import { MatSnackBar } from '@angular/material/snack-bar';

import {
  BulkOrderStatusResult,
  CartItem,
  CreateSupplyKitPayload,
  Order,
  OrderFilter,
  SupplyKit,
} from '../../models/order.model';
import { AuthService } from '../auth/auth.service';
import { localStorageService } from '../common/localstorage';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private ordersUrl = `${environment.apiUrl}/orders`;
  private supplyKitsUrl = `${environment.apiUrl}/supply-kits`;
  private currentUserId: string | null = null;

  // Cart management
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  cartItems$ = this.cartItemsSubject.asObservable();

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
    public localStorageService: localStorageService,
    private authService: AuthService,
  ) {
    this.authService.currentUser$.pipe(takeUntilDestroyed()).subscribe(user => {
      if (user?._id) {
        this.currentUserId = user._id;
        this.localStorageService.removeCustomToken('cart');
        const savedCart = this.localStorageService.getCustomToken(
          this.getCartStorageKey(user._id)!,
        );
        this.cartItemsSubject.next(this.safeParseCart(savedCart));
      } else {
        this.resetInMemoryCart();
      }
    });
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
    const key = this.getCartStorageKey();
    if (key) {
      this.localStorageService.removeCustomToken(key);
    }
    this.localStorageService.removeCustomToken('cart');
    this.snackBar.open('Cart cleared', 'Close', { duration: 2000 });
  }

  resetInMemoryCart(): void {
    const key = this.getCartStorageKey();
    if (key) {
      this.localStorageService.removeCustomToken(key);
    }
    this.localStorageService.removeCustomToken('cart');
    this.currentUserId = null;
    this.cartItemsSubject.next([]);
  }

  // Order methods
  getUserOrders(filter?: OrderFilter): Observable<Order[]> {
    const params = this.buildOrderParams(filter, false);
    return this.http.get<Order[]>(`${this.ordersUrl}/my-orders`, { params });
  }

  getAllOrders(filter?: OrderFilter): Observable<Order[]> {
    const params = this.buildOrderParams(filter, true);
    return this.http.get<Order[]>(this.ordersUrl, { params });
  }

  private buildOrderParams(filter: OrderFilter | undefined, includeUserId: boolean): HttpParams {
    let params = new HttpParams();
    if (!filter) {
      return params;
    }

    if (filter.status) {
      params = params.set('status', filter.status);
    }
    if (filter.startDate) {
      params = params.set('startDate', filter.startDate.toISOString());
    }
    if (filter.endDate) {
      params = params.set('endDate', filter.endDate.toISOString());
    }
    if (includeUserId && filter.userId) {
      params = params.set('userId', filter.userId);
    }
    if (typeof filter.page === 'number' && Number.isInteger(filter.page) && filter.page >= 1) {
      params = params.set('page', String(filter.page));
    }
    if (typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit >= 1) {
      const clampedLimit = Math.min(100, Math.max(1, Math.floor(filter.limit)));
      params = params.set('limit', String(clampedLimit));
    }
    return params;
  }

  getOrderById(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.ordersUrl}/${encodeURIComponent(id)}`);
  }

  submitOrder(items: CartItem[], comments?: string): Observable<Order> {
    if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
      return throwError(() => new Error('Order must contain between 1 and 50 items'));
    }

    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return throwError(() => new Error('Item quantity must be an integer >= 1'));
      }
    }

    const orderItems = items.map(item => ({
      inventoryItem: item._id,
      quantity: item.quantity,
    }));

    const trimmedComments = typeof comments === 'string' ? comments.trim() : '';
    const body = trimmedComments
      ? { items: orderItems, comments: trimmedComments }
      : { items: orderItems };

    return this.http.post<Order>(this.ordersUrl, body).pipe(
      tap(() => {
        this.clearCart();
        this.snackBar.open('Order submitted successfully', 'Close', { duration: 3000 });
      }),
    );
  }

  updateOrderStatus(orderId: string, status: string, comments?: string): Observable<Order> {
    return this.http
      .put<Order>(`${this.ordersUrl}/${encodeURIComponent(orderId)}/status`, { status, comments })
      .pipe(
        tap(() => {
          this.snackBar.open(`Order ${status} successfully`, 'Close', { duration: 3000 });
        }),
      );
  }

  bulkUpdateOrderStatus(
    orderIds: string[],
    status: 'approved' | 'rejected' | 'delivered',
    comments?: string,
  ): Observable<BulkOrderStatusResult> {
    const cleanIds = orderIds.map(id => id.trim()).filter(Boolean);
    if (cleanIds.length === 0) {
      return throwError(() => new Error('Select at least one order'));
    }
    const body = comments?.trim()
      ? { orderIds: cleanIds, status, comments: comments.trim() }
      : { orderIds: cleanIds, status };
    return this.http.patch<BulkOrderStatusResult>(`${this.ordersUrl}/bulk-status`, body).pipe(
      tap(res => {
        const count = res.updated?.length ?? 0;
        this.snackBar.open(`Updated ${count} order(s) to ${status}`, 'Close', { duration: 3000 });
      }),
    );
  }

  reorderToCart(order: Order): void {
    for (const item of order.items) {
      this.addToCart({
        _id: item.inventoryItem,
        inventoryItem: item.inventoryItem,
        name: item.name,
        description: '',
        quantity: Math.max(1, Math.floor(item.quantity)),
        unit: item.unit,
      });
    }
  }

  getSupplyKits(): Observable<SupplyKit[]> {
    return this.http.get<SupplyKit[]>(this.supplyKitsUrl);
  }

  createSupplyKit(payload: CreateSupplyKitPayload): Observable<SupplyKit> {
    const cleanPayload: CreateSupplyKitPayload = {
      name: payload.name.trim(),
      description: payload.description?.trim(),
      scope: payload.scope,
      items: payload.items.map(i => ({
        inventoryItem: i.inventoryItem,
        name: i.name,
        quantity: Math.max(1, Math.floor(i.quantity)),
        unit: i.unit,
      })),
    };
    return this.http.post<SupplyKit>(this.supplyKitsUrl, cleanPayload).pipe(
      tap(() => {
        this.snackBar.open('Supply kit saved', 'Close', { duration: 3000 });
      }),
    );
  }

  deleteSupplyKit(id: string): Observable<unknown> {
    return this.http.delete(`${this.supplyKitsUrl}/${encodeURIComponent(id)}`).pipe(
      tap(() => {
        this.snackBar.open('Supply kit deleted', 'Close', { duration: 3000 });
      }),
    );
  }

  applySupplyKitToCart(kit: SupplyKit): void {
    for (const item of kit.items) {
      this.addToCart({
        _id: item.inventoryItem,
        inventoryItem: item.inventoryItem,
        name: item.name,
        description: kit.description ?? '',
        quantity: Math.max(1, Math.floor(item.quantity)),
        unit: item.unit,
      });
    }
  }

  private getCartStorageKey(userId: string | null = this.currentUserId): string | null {
    return userId ? `cart:${userId}` : null;
  }

  private safeParseCart(raw: string | null): CartItem[] {
    if (!raw) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveCartToLocalStorage(): void {
    const key = this.getCartStorageKey();
    if (key) {
      this.localStorageService.setCustomToken(key, JSON.stringify(this.cartItemsSubject.value));
    }
  }
}
