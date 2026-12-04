import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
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
  displayedColumns: string[] = [
    'image',
    'name',
    'category',
    'availableQuantity',
    'status',
    'actions',
  ];

  inventory$: Observable<any[]>;
  category$: Observable<any[]>;
  inventoryLoading$: Observable<boolean>;
  isAdmin: boolean = false;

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
      search: [''],
      category: [''],
      status: [''],
    });
  }

  ngOnInit(): void {
    this.store.dispatch(loadCategory());
    this.store.dispatch(loadInventory({ filter: {} }));

    // Check if user is admin
    this.isAdmin = this.authService.isAdmin();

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

  applyFilter(filterValue: InventoryFilter): void {
    this.isLoading = true;

    this.store.dispatch(loadInventory({ filter: filterValue }));
  }

  clearFilters(): void {
    this.filterForm.reset({
      search: '',
      category: '',
      status: '',
    });
    this.store.dispatch(loadInventory({ filter: {} }));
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

  addNewItem(): void {
    this.router.navigate(['/inventory/add']);
  }
}
