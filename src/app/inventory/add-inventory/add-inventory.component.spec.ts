import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';

import { MaterialModule } from '../../material.module';
import { AddInventoryComponent } from './add-inventory.component';

describe('AddInventoryComponent', () => {
  let component: AddInventoryComponent;
  let fixture: ComponentFixture<AddInventoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [AddInventoryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AddInventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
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
});
