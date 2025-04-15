import { Component, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { InventoryFilter, InventoryItem } from '../../core/models/inventory.model';
import { InventoryService } from '../../core/services/inventory/inventory.service';
import { OrderService } from '../../core/services/order/order-service.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CartItem } from '../../core/models/order.model';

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

  inventory$: Observable<any[]>;
  category$: Observable<any[]>;
  inventoryLoading$: Observable<boolean>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private inventoryService: InventoryService,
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
}
