import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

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
  let currentUserSubject: BehaviorSubject<User | null>;

  beforeEach(() => {
    localStorage.clear();
    currentUserSubject = new BehaviorSubject<User | null>(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        {
          provide: AuthService,
          useValue: {
            currentUser$: currentUserSubject.asObservable(),
          },
        },
      ],
    });
    service = TestBed.inject(OrderService);
  });

  afterEach(() => {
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
});
