import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject } from 'rxjs';

import { environment } from '../../../../environments/environments';
import { CartItem } from '../../models/order.model';
import { User } from '../../models/user.model';
import { AuthService } from '../auth/auth.service';
import { OrderService } from './order-service.service';

function createMockUser(id: string): User {
  return {
    _id: id,
    name: `User ${id}`,
    email: `${id}@example.com`,
    role: 'employee',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

function createCartItem(id: string, quantity = 1): CartItem {
  return {
    _id: id,
    inventoryItem: id,
    name: `Item ${id}`,
    quantity,
    unit: 'pcs',
    description: `Description for ${id}`,
  };
}

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;
  let currentUserSubject: BehaviorSubject<User | null>;

  beforeEach(() => {
    localStorage.clear();
    currentUserSubject = new BehaviorSubject<User | null>(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            currentUser$: currentUserSubject.asObservable(),
          },
        },
      ],
    });
    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('OrderService user-scoped cart isolation', () => {
    it('clears in-memory and persisted cart when AuthService emits null user (logout)', () => {
      currentUserSubject.next(createMockUser('user-a'));
      service.addToCart(createCartItem('item-1', 2));

      expect(service.getCartItems().length).toBe(1);
      expect(localStorage.getItem('cart:user-a')).not.toBeNull();

      currentUserSubject.next(null);

      expect(service.getCartItems()).toEqual([]);
      expect(localStorage.getItem('cart:user-a')).toBeNull();
      expect(localStorage.getItem('cart')).toBeNull();
    });

    it('isolates cart storage between User A and User B', () => {
      currentUserSubject.next(createMockUser('user-a'));
      service.addToCart(createCartItem('item-1', 3));
      expect(service.getCartItems().length).toBe(1);

      currentUserSubject.next(createMockUser('user-b'));
      expect(service.getCartItems()).toEqual([]);

      service.addToCart(createCartItem('item-2', 1));
      expect(service.getCartItems().map(i => i._id)).toEqual(['item-2']);

      currentUserSubject.next(createMockUser('user-a'));
      expect(service.getCartItems().map(i => i._id)).toEqual(['item-1']);
    });

    it('handles corrupted JSON in localStorage cart gracefully without throwing', () => {
      localStorage.setItem('cart:user-corrupt', '{invalid-json');
      localStorage.setItem('cart', '{invalid-legacy-json');

      expect(() => currentUserSubject.next(createMockUser('user-corrupt'))).not.toThrow();
      expect(service.getCartItems()).toEqual([]);
      expect(localStorage.getItem('cart')).toBeNull();
    });
  });

  describe('OrderService bounds & pagination', () => {
    it('submitOrder() rejects < 1 or > 50 items and non-integer or < 1 quantities', () => {
      let emptyErr = false;
      service.submitOrder([]).subscribe({ error: () => (emptyErr = true) });
      expect(emptyErr).toBe(true);

      const tooMany = Array.from({ length: 51 }, (_, i) => createCartItem(`item-${i}`, 1));
      let tooManyErr = false;
      service.submitOrder(tooMany).subscribe({ error: () => (tooManyErr = true) });
      expect(tooManyErr).toBe(true);

      let nonIntErr = false;
      service
        .submitOrder([createCartItem('item-1', 1.5)])
        .subscribe({ error: () => (nonIntErr = true) });
      expect(nonIntErr).toBe(true);

      let zeroErr = false;
      service
        .submitOrder([createCartItem('item-1', 0)])
        .subscribe({ error: () => (zeroErr = true) });
      expect(zeroErr).toBe(true);

      httpMock.expectNone(`${environment.apiUrl}/orders`);
    });

    it('submitOrder() sends minimal { items: [{ inventoryItem, quantity }], comments }', () => {
      service.submitOrder([createCartItem('item-1', 2)], 'Urgent').subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        items: [{ inventoryItem: 'item-1', quantity: 2 }],
        comments: 'Urgent',
      });
      req.flush({});
    });

    it('getUserOrders() and getAllOrders() pass page and clamped limit <= 100', () => {
      service.getUserOrders({ page: 2, limit: 150 }).subscribe();
      const myReq = httpMock.expectOne(r => r.url === `${environment.apiUrl}/orders/my-orders`);
      expect(myReq.request.params.get('page')).toBe('2');
      expect(myReq.request.params.get('limit')).toBe('100');
      myReq.flush([]);

      service.getAllOrders({ page: 3, limit: 120 }).subscribe();
      const allReq = httpMock.expectOne(r => r.url === `${environment.apiUrl}/orders`);
      expect(allReq.request.params.get('page')).toBe('3');
      expect(allReq.request.params.get('limit')).toBe('100');
      allReq.flush([]);
    });
  });
});
