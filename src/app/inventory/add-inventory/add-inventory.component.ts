import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { MatSnackBar } from '@angular/material/snack-bar';

import { extractHttpErrorMessage } from '../../core/interceptor/error-handling/error-handling.interceptor';
import { InventoryService } from '../../core/services/inventory/inventory.service';

export interface ItemImagePreset {
  label: string;
  src: string;
}

const DEFAULT_ITEM_IMAGE = 'images/inventory/notebook.svg';
const REQUIRED_CONTROL_NAMES = [
  'name',
  'category',
  'description',
  'quantity',
  'availableQuantity',
  'unit',
] as const;

export const availableNotGreaterThanTotalValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const quantity = Number(group.get('quantity')?.value);
  const available = Number(group.get('availableQuantity')?.value);

  if (Number.isFinite(quantity) && Number.isFinite(available) && available > quantity) {
    return { availableExceedsTotal: true };
  }

  return null;
};

@Component({
  selector: 'app-add-inventory',
  standalone: false,
  templateUrl: './add-inventory.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './add-inventory.component.scss',
})
export class AddInventoryComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  inventoryForm!: FormGroup;
  categories: string[] = [];
  isSubmitting = false;
  showNewCategory = false;
  newCategoryError = '';
  showCustomImageUrl = false;
  imageLoadError = false;
  private availableManuallyEdited = false;

  readonly unitPresets: readonly string[] = ['pcs', 'boxes', 'reams', 'packs', 'sets'];

  readonly itemImages: readonly ItemImagePreset[] = [
    { label: 'Notebook', src: 'images/inventory/notebook.svg' },
    { label: 'Pen', src: 'images/inventory/pen.svg' },
    { label: 'Paper', src: 'images/inventory/paper.svg' },
    { label: 'Folder', src: 'images/inventory/folder.svg' },
    { label: 'Stapler', src: 'images/inventory/stapler.svg' },
    { label: 'Scissors', src: 'images/inventory/scissors.svg' },
    { label: 'Clips', src: 'images/inventory/clips.svg' },
    { label: 'Sticky Notes', src: 'images/inventory/sticky-notes.svg' },
  ];

  constructor(
    private formBuilder: FormBuilder,
    private inventoryService: InventoryService,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.createForm();
    this.loadCategories();
  }

  createForm(): void {
    this.inventoryForm = this.formBuilder.group(
      {
        name: ['', [Validators.required, Validators.maxLength(100)]],
        description: ['', [Validators.required, Validators.maxLength(1000)]],
        category: ['', [Validators.required, Validators.maxLength(100)]],
        quantity: [0, [Validators.required, Validators.min(0)]],
        availableQuantity: [0, [Validators.required, Validators.min(0)]],
        unit: ['', [Validators.required, Validators.maxLength(50)]],
        location: ['', [Validators.maxLength(100)]],
        lowStockThreshold: [5, [Validators.min(0)]],
        image: [DEFAULT_ITEM_IMAGE, [Validators.maxLength(500)]],
      },
      { validators: availableNotGreaterThanTotalValidator },
    );

    this.inventoryForm
      .get('quantity')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(rawQuantity => {
        if (this.availableManuallyEdited) {
          return;
        }
        const parsed = Number(rawQuantity);
        const synced = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
        this.inventoryForm.get('availableQuantity')?.setValue(synced, { emitEvent: false });
        this.inventoryForm.updateValueAndValidity({ emitEvent: false });
      });
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe({
      next: categories => {
        this.categories = categories;
      },
      error: error => {
        console.error('Error fetching categories', error);
        this.snackBar.open('Error loading categories', 'Close', { duration: 3000 });
      },
    });
  }

  onAvailableManualInput(): void {
    this.availableManuallyEdited = true;
  }

  toggleNewCategory(): void {
    this.showNewCategory = !this.showNewCategory;
    this.newCategoryError = '';
  }

  addNewCategory(input: string): boolean {
    const trimmed = input.trim();
    if (!trimmed) {
      this.newCategoryError = 'Enter a category name';
      return false;
    }
    if (trimmed.length > 100) {
      this.newCategoryError = 'Category cannot exceed 100 characters';
      return false;
    }

    const existing = this.categories.find(
      category => category.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      this.inventoryForm.get('category')?.setValue(existing);
    } else {
      this.categories = [...this.categories, trimmed];
      this.inventoryForm.get('category')?.setValue(trimmed);
    }

    this.newCategoryError = '';
    this.showNewCategory = false;
    return true;
  }

  selectUnit(unit: string): void {
    const control = this.inventoryForm.get('unit');
    control?.setValue(unit);
    control?.markAsDirty();
    control?.markAsTouched();
  }

  selectImage(src: string): void {
    this.inventoryForm.patchValue({ image: src });
    this.imageLoadError = false;
  }

  toggleCustomImageUrl(): void {
    this.showCustomImageUrl = !this.showCustomImageUrl;
  }

  onCustomImageInput(): void {
    this.imageLoadError = false;
  }

  onImageError(): void {
    this.imageLoadError = true;
  }

  get previewStatus(): 'available' | 'low' | 'out_of_stock' {
    const available = Number(this.inventoryForm?.get('availableQuantity')?.value);
    const rawThreshold = this.inventoryForm?.get('lowStockThreshold')?.value;
    const threshold =
      typeof rawThreshold === 'number' && Number.isFinite(rawThreshold) && rawThreshold >= 0
        ? rawThreshold
        : 5;

    if (!Number.isFinite(available) || available <= 0) {
      return 'out_of_stock';
    }
    if (available <= threshold) {
      return 'low';
    }
    return 'available';
  }

  get previewStatusLabel(): string {
    switch (this.previewStatus) {
      case 'out_of_stock':
        return 'Out of Stock';
      case 'low':
        return 'Low Stock';
      default:
        return 'Available';
    }
  }

  get previewStatusClass(): string {
    switch (this.previewStatus) {
      case 'out_of_stock':
        return 'oim-chip--out';
      case 'low':
        return 'oim-chip--low';
      default:
        return 'oim-chip--available';
    }
  }

  get previewStockPercent(): number {
    const quantity = Number(this.inventoryForm?.get('quantity')?.value);
    const available = Number(this.inventoryForm?.get('availableQuantity')?.value);
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(available)) {
      return 0;
    }
    return Math.min(100, Math.max(0, (available / quantity) * 100));
  }

  get descriptionLength(): number {
    const value = this.inventoryForm?.get('description')?.value;
    return typeof value === 'string' ? value.length : 0;
  }

  get missingRequiredCount(): number {
    if (!this.inventoryForm) {
      return REQUIRED_CONTROL_NAMES.length;
    }
    let count = 0;
    for (const name of REQUIRED_CONTROL_NAMES) {
      if (this.inventoryForm.get(name)?.invalid) {
        count += 1;
      }
    }
    if (this.inventoryForm.hasError('availableExceedsTotal')) {
      count += 1;
    }
    return count;
  }

  onSubmit(): void {
    if (this.inventoryForm.invalid) {
      this.inventoryForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const formData = this.inventoryForm.value;

    this.inventoryService.createInventoryItem(formData).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/inventory']);
      },
      error: error => {
        this.isSubmitting = false;
        console.error('Error adding inventory item', error);
        this.snackBar.open(extractHttpErrorMessage(error), 'Close', {
          duration: 3000,
        });
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/inventory']);
  }
}
