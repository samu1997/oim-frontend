import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';

import { OrderService } from '../../core/services/order/order-service.service';
import { AuthService } from '../../core/services/auth/auth.service';

import { CartItem } from '../../core/models/order.model';
import { InventoryFilter, InventoryItem } from '../../core/models/inventory.model';

import { loadCategory, loadInventory } from '../../core/redux/actions/inventory.actions';
import {
  selectInventoryCategory,
  selectInventoryItems,
  selectInventoryLoading,
} from '../../core/redux/selectors/inventory.selector';
import { InventoryState } from '../../core/redux/reducers/inventory.reducer';

@Component({
  selector: 'app-list-inventory',
  standalone: false,
  templateUrl: './list-inventory.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list-inventory.component.scss',
})
export class ListInventoryComponent {
  inventoryItems: InventoryItem[] = [];
  dataSource = new MatTableDataSource<InventoryItem>([]);
  categories: string[] = [];
  filterForm: FormGroup;
  isLoading = true;
  viewMode: 'table' | 'grid' = 'table';
  displayedColumns: string[] = [
    'image',
    'name',
    'category',
    'availableQuantity',
    'status',
    'actions',
  ];

  inventory$: Observable<InventoryItem[]>;
  category$: Observable<string[]>;
  inventoryLoading$: Observable<boolean>;
  isAdmin: boolean = false;
  page = 1;
  limit = 50;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private formBuilder: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private store: Store<InventoryState>,
  ) {
    this.inventory$ = this.store.select(selectInventoryItems);
    this.inventoryLoading$ = this.store.select(selectInventoryLoading);
    this.category$ = this.store.select(selectInventoryCategory);

    this.filterForm = this.formBuilder.group({
      search: ['', [Validators.maxLength(100)]],
      category: [''],
      status: [''],
    });
  }

  ngOnInit(): void {
    this.store.dispatch(loadCategory());
    this.store.dispatch(loadInventory({ filter: { page: this.page, limit: this.limit } }));

    this.isAdmin = this.authService.isAdmin();

    this.filterForm.valueChanges.subscribe(filters => {
      this.page = 1;
      this.applyFilter(filters);
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  setViewMode(mode: 'table' | 'grid'): void {
    this.viewMode = mode;
  }

  navigateToPage(id: string): void {
    this.router.navigate([id], { relativeTo: this.route });
  }

  applyFilter(filterValue: InventoryFilter): void {
    this.isLoading = true;
    this.store.dispatch(
      loadInventory({ filter: { ...filterValue, page: this.page, limit: this.limit } }),
    );
  }

  clearFilters(): void {
    this.page = 1;
    this.filterForm.reset({
      search: '',
      category: '',
      status: '',
    });
    this.store.dispatch(loadInventory({ filter: { page: this.page, limit: this.limit } }));
  }

  prevPage(): void {
    if (this.page <= 1) {
      return;
    }
    this.page -= 1;
    this.applyFilter(this.filterForm.value);
  }

  nextPage(): void {
    this.page += 1;
    this.applyFilter(this.filterForm.value);
  }

  addToCart(item: InventoryItem): void {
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
        return 'oim-chip--available';
      case 'low':
        return 'oim-chip--low';
      case 'out_of_stock':
        return 'oim-chip--out';
      default:
        return '';
    }
  }

  addNewItem(): void {
    this.router.navigate(['/inventory/add']);
  }
}
