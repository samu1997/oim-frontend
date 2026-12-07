import {
  importProvidersFrom,
  NgZone,
  ɵprovideZonelessChangeDetectionInternal as provideZonelessChangeDetectionInternal,
  ɵZONELESS_ENABLED as ZONELESS_ENABLED,
} from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';

import { AppModule } from '../app.module';
import { MaterialModule } from '../material.module';
import { SharedModule } from '../shared/shared.module';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule, SharedModule],
      declarations: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('DashboardComponent with Angular 22 AppModule bootstrap providers', () => {
  it('should clear loading state in the DOM after API responses arrive without manual interaction', async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule, SharedModule],
      declarations: [DashboardComponent],
      providers: [
        provideZonelessChangeDetectionInternal(),
        importProvidersFrom(AppModule),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    const ngZone = TestBed.inject(NgZone);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DashboardComponent);

    fixture.autoDetectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.loading-container')).toBeTruthy();

    await new Promise<void>(resolve => {
      ngZone.run(() => {
        setTimeout(() => {
          httpMock.expectOne(req => req.url.includes('/analytics/dashboard')).flush({});
          httpMock.expectOne(req => req.url.includes('/orders/my-orders')).flush([]);
          httpMock.expectOne(req => req.url.includes('/inventory')).flush([]);
          resolve();
        }, 0);
      });
    });

    await fixture.whenStable();

    expect(fixture.componentInstance.isLoading).toBe(false);
    expect(compiled.querySelector('.loading-container')).toBeNull();
    expect(compiled.querySelector('.dashboard-content')).toBeTruthy();
    expect(TestBed.inject(ZONELESS_ENABLED)).toBe(false);

    httpMock.verify();
  });
});
