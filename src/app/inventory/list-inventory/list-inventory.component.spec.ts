import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';

import { inventoryReducer } from '../../core/redux/reducers/inventory.reducer';
import { MaterialModule } from '../../material.module';
import { ListInventoryComponent } from './list-inventory.component';

describe('ListInventoryComponent', () => {
  let component: ListInventoryComponent;
  let fixture: ComponentFixture<ListInventoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [ListInventoryComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideStore({ inventory: inventoryReducer }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ListInventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('tracks page and limit (default 1 and 50) and updates page via nextPage/prevPage', () => {
    expect(component.page).toBe(1);
    expect(component.limit).toBe(50);

    component.nextPage();
    expect(component.page).toBe(2);

    component.prevPage();
    expect(component.page).toBe(1);

    component.prevPage();
    expect(component.page).toBe(1);
  });

  it('caps search input at 100 chars', () => {
    component.filterForm.patchValue({ search: 'a'.repeat(101) });
    expect(component.filterForm.get('search')?.hasError('maxlength')).toBe(true);
  });
});
