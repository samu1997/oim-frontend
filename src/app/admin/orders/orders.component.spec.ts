import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';

import { MaterialModule } from '../../material.module';
import { OrdersComponent } from './orders.component';

describe('OrdersComponent', () => {
  let component: OrdersComponent;
  let fixture: ComponentFixture<OrdersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [OrdersComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(OrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('returns only valid order status transitions from state machine', () => {
    expect(component.getAllowedTransitions('pending')).toEqual(['approved', 'rejected']);
    expect(component.getAllowedTransitions('approved')).toEqual(['delivered', 'rejected']);
    expect(component.getAllowedTransitions('rejected')).toEqual([]);
    expect(component.getAllowedTransitions('delivered')).toEqual([]);
  });

  it('tracks page and limit (default 1 and 50) via nextPage/prevPage', () => {
    expect(component.page).toBe(1);
    expect(component.limit).toBe(50);

    component.nextPage();
    expect(component.page).toBe(2);

    component.prevPage();
    expect(component.page).toBe(1);

    component.prevPage();
    expect(component.page).toBe(1);
  });
});
