import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { MatSnackBar } from '@angular/material/snack-bar';

import { InventoryService } from '../../core/services/inventory/inventory.service';

@Component({
  selector: 'app-add-inventory',
  standalone: false,
  templateUrl: './add-inventory.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './add-inventory.component.scss',
})
export class AddInventoryComponent implements OnInit {
  inventoryForm!: FormGroup;
  categories: string[] = [];
  isSubmitting = false;

  // Sample images for inventory items
  itemImages = [
    'assets/images/inventory/notebook.jpg',
    'assets/images/inventory/pen.jpg',
    'assets/images/inventory/paper.jpg',
    'assets/images/inventory/folder.jpg',
    'assets/images/inventory/stapler.jpg',
    'assets/images/inventory/scissors.jpg',
    'assets/images/inventory/clips.jpg',
    'assets/images/inventory/sticky-notes.jpg',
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
    this.inventoryForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.maxLength(1000)]],
      category: ['', [Validators.required, Validators.maxLength(100)]],
      quantity: [0, [Validators.required, Validators.min(0)]],
      availableQuantity: [0, [Validators.required, Validators.min(0)]],
      unit: ['', [Validators.required, Validators.maxLength(50)]],
      location: ['', [Validators.maxLength(100)]],
      lowStockThreshold: [5, [Validators.min(0)]],
      image: ['assets/images/inventory/notebook.jpg', [Validators.maxLength(500)]],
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

  onSubmit(): void {
    if (this.inventoryForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    const formData = this.inventoryForm.value;

    this.inventoryService.createInventoryItem(formData).subscribe({
      next: response => {
        this.isSubmitting = false;
        this.snackBar.open('Inventory item added successfully', 'Close', { duration: 3000 });
        this.router.navigate(['/inventory']);
      },
      error: error => {
        this.isSubmitting = false;
        console.error('Error adding inventory item', error);
        this.snackBar.open(error.error.message || 'Error adding inventory item', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  selectImage(image: string): void {
    this.inventoryForm.patchValue({ image });
  }

  goBack(): void {
    this.router.navigate(['/inventory']);
  }

  addNewCategory(input: string): void {
    if (input && !this.categories.includes(input)) {
      this.categories.push(input);
      this.inventoryForm.get('category')?.setValue(input);
    }
  }
}
