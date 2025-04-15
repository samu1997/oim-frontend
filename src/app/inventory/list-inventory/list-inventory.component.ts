import { Component, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/services/api/api.service';
import { InventoryFilter, InventoryItem } from '../../core/models/inventory.model';
import { InventoryService } from '../../core/services/inventory/inventory.service';
import { OrderService } from '../../core/services/order/order-service.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CartItem } from '../../core/models/order.model';

import { loadInventory } from '../../core/states/inventory/inventory.actions';

@Component({
  selector: 'app-list-inventory',
  standalone: false,
  templateUrl: './list-inventory.component.html',
  styleUrl: './list-inventory.component.css',
})
export class ListInventoryComponent {
  inventoryItems: InventoryItem[] = [];
  dataSource = new MatTableDataSource<InventoryItem>([]);
  categories: string[] = [];
  filterForm: FormGroup;
  isLoading = true;
  displayedColumns: string[] = [
    'image',
    'name',
    'category',
    'availableQuantity',
    'status',
    'actions',
  ];

  // inventory$: Observable<any[]>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // Inventory item images (randomly assigned)
  itemImages = [
    'https://images.unsplash.com/photo-1487017159836-4e23ece2e4cf',
    'https://images.unsplash.com/photo-1517048676732-d65bc937f952',
    'https://images.unsplash.com/photo-1431540015161-0bf868a2d407',
    'https://images.unsplash.com/photo-1497215728101-856f4ea42174',
    'https://images.unsplash.com/photo-1497366754035-f200968a6e72',
    'https://images.unsplash.com/photo-1497366811353-6870744d04b2',
  ];

  constructor(
    private readonly apiService: ApiService,
    private inventoryService: InventoryService,
    private orderService: OrderService,
    private formBuilder: FormBuilder,
    private snackBar: MatSnackBar,
    private router: Router,
    private route: ActivatedRoute,
    // private store: Store,
  ) {
    // this.inventory$ = this.store.select((state: any) => state.inventory.items);
    // console.log('this.inventory', this.inventory$);

    this.filterForm = this.formBuilder.group({
      search: [''],
      category: [''],
      status: [''],
    });
  }

  ngOnInit(): void {
    this.loadInventory();
    this.loadCategories();
    // this.store.dispatch(loadInventory());

    // Subscribe to filter form changes
    this.filterForm.valueChanges.subscribe(filters => {
      this.applyFilter(filters);
    });
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  navigateToPage(id: string) {
    this.router.navigate([id], { relativeTo: this.route });
  }

  loadInventory(): void {
    this.isLoading = true;
    this.inventoryService.getInventoryItems().subscribe(
      items => {
        // Assign random images for visualization
        this.inventoryItems = items.map(item => ({
          ...item,
          image: item.image || this.itemImages[Math.floor(Math.random() * this.itemImages.length)],
        }));
        this.dataSource.data = this.inventoryItems;
        this.isLoading = false;
      },
      error => {
        console.error('Error loading inventory:', error);
        this.snackBar.open('Failed to load inventory items', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    );
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe(
      categories => {
        this.categories = categories;
      },
      error => {
        console.error('Error loading categories:', error);
      },
    );
  }

  applyFilter(filterValue: InventoryFilter): void {
    this.isLoading = true;

    this.inventoryService.getInventoryItems(filterValue).subscribe(
      items => {
        // Assign random images for visualization
        this.inventoryItems = items.map(item => ({
          ...item,
          image: item.image || this.itemImages[Math.floor(Math.random() * this.itemImages.length)],
        }));
        this.dataSource.data = this.inventoryItems;
        this.isLoading = false;
      },
      error => {
        console.error('Error filtering inventory:', error);
        this.isLoading = false;
      },
    );
  }

  clearFilters(): void {
    this.filterForm.reset({
      search: '',
      category: '',
      status: '',
    });
    this.loadInventory();
  }

  addToCart(item: InventoryItem): void {
    // Convert inventory item to cart item
    const cartItem: CartItem = {
      _id: item._id,
      inventoryItem: item._id,
      name: item.name,
      description: item.description,
      quantity: 1,
      unit: item.unit,
      image: item.image,
    };

    this.orderService.addToCart(cartItem);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'available':
        return 'status-available';
      case 'low':
        return 'status-low';
      case 'out_of_stock':
        return 'status-out';
      default:
        return '';
    }
  }
}
