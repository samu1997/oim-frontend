import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';

import { vi } from 'vitest';

import { environment } from '../../../environments/environments';
import { MaterialModule } from '../../material.module';
import { AddInventoryComponent } from './add-inventory.component';

describe('AddInventoryComponent', () => {
  let component: AddInventoryComponent;
  let fixture: ComponentFixture<AddInventoryComponent>;
  let httpMock: HttpTestingController;
  let snackBar: MatSnackBar;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [AddInventoryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AddInventoryComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    snackBar = TestBed.inject(MatSnackBar);
    router = TestBed.inject(Router);
    fixture.detectChanges();

    const categoriesReq = httpMock.expectOne(`${environment.apiUrl}/inventory/categories`);
    categoriesReq.flush(['Stationery', 'Electronics']);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('enforces maxlength bounds on name, description, category, location, unit, image', () => {
    component.inventoryForm.patchValue({
      name: 'a'.repeat(101),
      description: 'b'.repeat(1001),
      category: 'c'.repeat(101),
      location: 'd'.repeat(101),
      unit: 'e'.repeat(51),
      image: 'f'.repeat(501),
    });

    expect(component.inventoryForm.get('name')?.hasError('maxlength')).toBe(true);
    expect(component.inventoryForm.get('description')?.hasError('maxlength')).toBe(true);
    expect(component.inventoryForm.get('category')?.hasError('maxlength')).toBe(true);
    expect(component.inventoryForm.get('location')?.hasError('maxlength')).toBe(true);
    expect(component.inventoryForm.get('unit')?.hasError('maxlength')).toBe(true);
    expect(component.inventoryForm.get('image')?.hasError('maxlength')).toBe(true);
  });

  it('rejects availableQuantity greater than total quantity', () => {
    // Arrange & Act
    component.inventoryForm.patchValue({
      quantity: 10,
      availableQuantity: 15,
    });

    // Assert
    expect(component.inventoryForm.hasError('availableExceedsTotal')).toBe(true);
    expect(component.inventoryForm.invalid).toBe(true);
  });

  it('auto-syncs availableQuantity with quantity until manually edited', () => {
    // Arrange & Act: initial auto-sync
    component.inventoryForm.get('quantity')?.setValue(24);
    expect(component.inventoryForm.get('availableQuantity')?.value).toBe(24);

    // Act: manual edit stops auto-sync
    component.onAvailableManualInput();
    component.inventoryForm.get('availableQuantity')?.setValue(12);
    component.inventoryForm.get('quantity')?.setValue(30);

    // Assert
    expect(component.inventoryForm.get('availableQuantity')?.value).toBe(12);
  });

  it('trims new categories, prevents case-insensitive duplicates, and selects category', () => {
    // Arrange
    component.showNewCategory = true;

    // Act: blank input fails
    expect(component.addNewCategory('   ')).toBe(false);
    expect(component.newCategoryError).toBe('Enter a category name');

    // Act: case-insensitive duplicate selects existing without duplicating
    expect(component.addNewCategory('  stationery  ')).toBe(true);
    expect(component.categories).toEqual(['Stationery', 'Electronics']);
    expect(component.inventoryForm.get('category')?.value).toBe('Stationery');
    expect(component.showNewCategory).toBe(false);

    // Act: brand new category appends and selects
    component.showNewCategory = true;
    expect(component.addNewCategory('  Peripherals  ')).toBe(true);
    expect(component.categories).toEqual(['Stationery', 'Electronics', 'Peripherals']);
    expect(component.inventoryForm.get('category')?.value).toBe('Peripherals');
  });

  it('updates unit and image presets and resets imageLoadError', () => {
    // Arrange
    component.imageLoadError = true;

    // Act
    component.selectUnit('boxes');
    component.selectImage('images/inventory/stapler.svg');

    // Assert
    expect(component.inventoryForm.get('unit')?.value).toBe('boxes');
    expect(component.inventoryForm.get('image')?.value).toBe('images/inventory/stapler.svg');
    expect(component.imageLoadError).toBe(false);
  });

  it('computes previewStatus based on availableQuantity and lowStockThreshold', () => {
    // Out of stock
    component.inventoryForm.patchValue({
      quantity: 20,
      availableQuantity: 0,
      lowStockThreshold: 5,
    });
    expect(component.previewStatus).toBe('out_of_stock');
    expect(component.previewStatusLabel).toBe('Out of Stock');

    // Low stock
    component.inventoryForm.patchValue({
      quantity: 20,
      availableQuantity: 5,
      lowStockThreshold: 5,
    });
    expect(component.previewStatus).toBe('low');
    expect(component.previewStatusLabel).toBe('Low Stock');

    // Available
    component.inventoryForm.patchValue({
      quantity: 20,
      availableQuantity: 12,
      lowStockThreshold: 5,
    });
    expect(component.previewStatus).toBe('available');
    expect(component.previewStatusLabel).toBe('Available');
  });

  it('surfaces safe error message via extractHttpErrorMessage when error body is null', () => {
    // Arrange
    const snackSpy = vi.spyOn(snackBar, 'open');
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    component.inventoryForm.patchValue({
      name: 'Printer Toner',
      description: 'Black laser toner cartridge',
      category: 'Electronics',
      quantity: 10,
      availableQuantity: 10,
      unit: 'pcs',
    });

    // Act
    component.onSubmit();
    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    req.flush(null, { status: 500, statusText: 'Server Error' });

    // Assert
    expect(component.isSubmitting).toBe(false);
    expect(snackSpy).toHaveBeenCalledWith(
      expect.stringContaining('500 Server Error'),
      'Close',
      expect.objectContaining({ duration: 3000 }),
    );
    errorSpy.mockRestore();
  });

  it('navigates to /inventory on successful submit without duplicate snackbar', () => {
    // Arrange
    const snackSpy = vi.spyOn(snackBar, 'open');
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.inventoryForm.patchValue({
      name: 'Sticky Notes',
      description: 'Yellow 3x3 pads',
      category: 'Stationery',
      quantity: 15,
      availableQuantity: 15,
      unit: 'packs',
    });

    // Act
    component.onSubmit();
    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    req.flush({ _id: '123', name: 'Sticky Notes' });

    // Assert
    expect(component.isSubmitting).toBe(false);
    expect(snackSpy).toHaveBeenCalledTimes(1);
    expect(navSpy).toHaveBeenCalledWith(['/inventory']);
  });
});
