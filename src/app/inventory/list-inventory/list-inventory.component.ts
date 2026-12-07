import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  Inject,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, take } from 'rxjs/operators';
import { Store } from '@ngrx/store';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';

import { OrderService } from '../../core/services/order/order-service.service';
import { AuthService } from '../../core/services/auth/auth.service';
import { InventoryService } from '../../core/services/inventory/inventory.service';
import { downloadCsvFile } from '../../core/utils/export.utils';
import { buildQrSvgPath } from '../../core/utils/qr.utils';

import { CartItem } from '../../core/models/order.model';
import {
  InventoryFilter,
  InventoryItem,
  StockAdjustment,
  StockAdjustmentReason,
} from '../../core/models/inventory.model';

import { loadCategory, loadInventory } from '../../core/redux/actions/inventory.actions';
import {
  selectInventoryCategory,
  selectInventoryItems,
  selectInventoryLoading,
} from '../../core/redux/selectors/inventory.selector';
import { InventoryState } from '../../core/redux/reducers/inventory.reducer';

export interface QrLabelEntry {
  item: InventoryItem;
  size: number;
  path: string;
}

@Component({
  selector: 'app-list-inventory',
  standalone: false,
  templateUrl: './list-inventory.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list-inventory.component.scss',
})
export class ListInventoryComponent implements OnDestroy {
  inventoryItems: InventoryItem[] = [];
  dataSource = new MatTableDataSource<InventoryItem>([]);
  categories: string[] = [];
  filterForm: FormGroup;
  adjustForm: FormGroup;
  isLoading = true;
  viewMode: 'table' | 'grid' = 'table';
  groupByLocation = false;
  printMode: 'none' | 'list' | 'labels' = 'none';
  printItems: InventoryItem[] = [];
  qrLabels: QrLabelEntry[] = [];
  printedAt = new Date();

  showQuickScan = false;
  scanInput = '';
  scannedItem: InventoryItem | null = null;
  cameraScanning = false;
  cameraSupported = false;
  private mediaStream: MediaStream | null = null;

  selectedStockItem: InventoryItem | null = null;
  stockHistory: StockAdjustment[] = [];
  stockHistoryLoading = false;
  isAdjusting = false;
  readonly adjustmentReasons: StockAdjustmentReason[] = [
    'restock',
    'damaged',
    'returned',
    'correction',
  ];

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
  isAdmin = false;
  canManageStock = false;
  page = 1;
  limit = 50;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private inventoryService: InventoryService,
    private formBuilder: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private store: Store<InventoryState>,
    private snackBar: MatSnackBar,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {
    this.inventory$ = this.store.select(selectInventoryItems);
    this.inventoryLoading$ = this.store.select(selectInventoryLoading);
    this.category$ = this.store.select(selectInventoryCategory);

    this.filterForm = this.formBuilder.group({
      search: ['', [Validators.maxLength(100)]],
      category: [''],
      status: [''],
      location: ['', [Validators.maxLength(100)]],
    });

    this.adjustForm = this.formBuilder.group({
      delta: [1, [Validators.required]],
      reason: ['restock', [Validators.required]],
      note: ['', [Validators.maxLength(200)]],
    });

    if (isPlatformBrowser(this.platformId)) {
      this.cameraSupported = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
    }
  }

  ngOnInit(): void {
    this.store.dispatch(loadCategory());
    this.store.dispatch(loadInventory({ filter: { page: this.page, limit: this.limit } }));

    this.isAdmin = this.authService.isAdmin();
    this.canManageStock = this.authService.hasAnyRole(['warehouse', 'admin', 'superAdmin']);

    this.inventory$.subscribe(items => {
      this.inventoryItems = items ?? [];
      this.dataSource.data = this.inventoryItems;
    });

    this.filterForm.valueChanges.subscribe(filters => {
      this.page = 1;
      this.applyFilter(filters);
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.stopCameraScan();
  }

  setViewMode(mode: 'table' | 'grid'): void {
    this.viewMode = mode;
  }

  toggleGroupByLocation(): void {
    this.groupByLocation = !this.groupByLocation;
  }

  groupedItems(
    items: readonly InventoryItem[],
  ): Array<{ location: string; items: InventoryItem[] }> {
    const groups = new Map<string, InventoryItem[]>();
    for (const item of items) {
      const key = item.location?.trim() || 'Unassigned Location';
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).map(([location, list]) => ({ location, items: list }));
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
      location: '',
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

  private fetchAllForExport(): Observable<InventoryItem[]> {
    return this.inventoryService
      .exportInventory(this.filterForm.value)
      .pipe(catchError(() => of(this.inventoryItems)));
  }

  printInventoryList(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.fetchAllForExport()
      .pipe(take(1))
      .subscribe(items => {
        this.printItems = items;
        this.printedAt = new Date();
        this.printMode = 'list';
        setTimeout(() => window.print(), 50);
      });
  }

  printQrLabels(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.fetchAllForExport()
      .pipe(take(1))
      .subscribe(items => {
        this.qrLabels = items.map(item => {
          const qr = buildQrSvgPath(`/inventory/${item._id}`);
          return { item, size: qr.size, path: qr.path };
        });
        this.printedAt = new Date();
        this.printMode = 'labels';
        setTimeout(() => window.print(), 50);
      });
  }

  exportInventoryCsv(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.fetchAllForExport()
      .pipe(take(1))
      .subscribe(items => {
        const headers = [
          'ID',
          'Name',
          'Category',
          'Location',
          'Available Quantity',
          'Total Quantity',
          'Unit',
          'Low Stock Threshold',
          'Status',
        ];
        const rows = items.map(item => [
          item._id,
          item.name,
          item.category,
          item.location ?? '',
          item.availableQuantity,
          item.quantity,
          item.unit,
          item.lowStockThreshold ?? '',
          item.status,
        ]);
        const dateTag = new Date().toISOString().slice(0, 10);
        downloadCsvFile(`inventory-${dateTag}.csv`, headers, rows);
        this.snackBar.open(`Exported ${items.length} inventory item(s)`, 'Close', {
          duration: 3000,
        });
      });
  }

  toggleQuickScan(): void {
    this.showQuickScan = !this.showQuickScan;
    if (!this.showQuickScan) {
      this.stopCameraScan();
      this.scannedItem = null;
      this.scanInput = '';
    }
  }

  lookupScannedCode(rawValue: string): void {
    const cleaned = rawValue.trim();
    if (!cleaned) {
      return;
    }
    const idMatch = cleaned.match(/\/inventory\/([^/?#]+)/);
    const lookupId = idMatch ? idMatch[1] : cleaned;

    const localMatch = this.inventoryItems.find(
      item => item._id === lookupId || item.name.toLowerCase() === lookupId.toLowerCase(),
    );
    if (localMatch) {
      this.scannedItem = localMatch;
      return;
    }

    this.inventoryService.getInventoryItem(lookupId).subscribe({
      next: item => {
        this.scannedItem = item;
      },
      error: () => {
        this.scannedItem = null;
        this.snackBar.open('No matching inventory item found for code', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  async startCameraScan(videoEl: HTMLVideoElement): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !this.cameraSupported) {
      return;
    }
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      videoEl.srcObject = this.mediaStream;
      await videoEl.play();
      this.cameraScanning = true;

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
          };
        }
      ).BarcodeDetector;
      if (!DetectorCtor) {
        return;
      }
      const detector = new DetectorCtor({ formats: ['qr_code', 'code_128', 'ean_13'] });

      const pollFrame = async (): Promise<void> => {
        if (!this.cameraScanning) return;
        try {
          const codes = await detector.detect(videoEl);
          if (codes.length > 0 && codes[0].rawValue) {
            this.scanInput = codes[0].rawValue;
            this.lookupScannedCode(codes[0].rawValue);
            this.stopCameraScan();
            return;
          }
        } catch {
          // Ignore single-frame decode errors
        }
        requestAnimationFrame(() => {
          void pollFrame();
        });
      };
      void pollFrame();
    } catch {
      this.snackBar.open('Unable to access camera', 'Close', { duration: 3000 });
      this.stopCameraScan();
    }
  }

  stopCameraScan(): void {
    this.cameraScanning = false;
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
  }

  openStockDrawer(item: InventoryItem): void {
    this.selectedStockItem = item;
    this.adjustForm.reset({ delta: 1, reason: 'restock', note: '' });
    this.stockHistoryLoading = true;
    this.inventoryService.getStockHistory(item._id).subscribe({
      next: history => {
        this.stockHistory = history;
        this.stockHistoryLoading = false;
      },
      error: () => {
        this.stockHistory = [];
        this.stockHistoryLoading = false;
      },
    });
  }

  closeStockDrawer(): void {
    this.selectedStockItem = null;
    this.stockHistory = [];
  }

  submitStockAdjustment(): void {
    if (!this.selectedStockItem || this.adjustForm.invalid) {
      return;
    }
    this.isAdjusting = true;
    const { delta, reason, note } = this.adjustForm.value;
    this.inventoryService
      .adjustStock(this.selectedStockItem._id, {
        delta: Number(delta),
        reason,
        note,
      })
      .subscribe({
        next: updated => {
          this.selectedStockItem = updated;
          this.isAdjusting = false;
          this.applyFilter(this.filterForm.value);
          this.openStockDrawer(updated);
        },
        error: () => {
          this.isAdjusting = false;
        },
      });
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
