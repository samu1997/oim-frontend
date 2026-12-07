import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import {
  InventoryFilter,
  InventoryItem,
  StockAdjustment,
  StockAdjustmentPayload,
} from '../../models/inventory.model';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private readonly apiUrl = `${environment.apiUrl}/inventory`;

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
  ) {}

  private buildFilterParams(filter?: InventoryFilter, includePagination = true): HttpParams {
    let params = new HttpParams();
    if (!filter) {
      return params;
    }

    if (typeof filter.search === 'string' && filter.search.trim().length > 0) {
      params = params.set('search', filter.search.trim().slice(0, 100));
    }
    if (typeof filter.category === 'string' && filter.category.trim().length > 0) {
      params = params.set('category', filter.category.trim());
    }
    if (filter.status) {
      params = params.set('status', filter.status);
    }
    if (typeof filter.location === 'string' && filter.location.trim().length > 0) {
      params = params.set('location', filter.location.trim().slice(0, 100));
    }

    if (includePagination) {
      if (typeof filter.page === 'number' && Number.isInteger(filter.page) && filter.page >= 1) {
        params = params.set('page', String(filter.page));
      }
      if (typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit >= 1) {
        const clampedLimit = Math.min(100, Math.max(1, Math.floor(filter.limit)));
        params = params.set('limit', String(clampedLimit));
      }
    }

    return params;
  }

  getInventoryItems(filter?: InventoryFilter): Observable<InventoryItem[]> {
    const params = this.buildFilterParams(filter, true);
    return this.http.get<InventoryItem[]>(this.apiUrl, { params });
  }

  exportInventory(filter?: InventoryFilter): Observable<InventoryItem[]> {
    const params = this.buildFilterParams(filter, false);
    return this.http.get<InventoryItem[]>(`${this.apiUrl}/export`, { params });
  }

  getInventoryItem(id: string): Observable<InventoryItem> {
    return this.http.get<InventoryItem>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  getCategories(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categories`);
  }

  createInventoryItem(inventoryData: Partial<InventoryItem>): Observable<InventoryItem> {
    const payload: Partial<InventoryItem> = {
      name: inventoryData.name,
      description: inventoryData.description,
      category: inventoryData.category,
      quantity: inventoryData.quantity,
      availableQuantity: inventoryData.availableQuantity,
      unit: inventoryData.unit,
      location: inventoryData.location,
      image: inventoryData.image,
    };
    if (
      typeof inventoryData.lowStockThreshold === 'number' &&
      Number.isFinite(inventoryData.lowStockThreshold) &&
      inventoryData.lowStockThreshold >= 0
    ) {
      payload.lowStockThreshold = Math.floor(inventoryData.lowStockThreshold);
    }

    return this.http.post<InventoryItem>(this.apiUrl, payload).pipe(
      tap(() => {
        this.snackBar.open('Inventory item created successfully', 'Close', { duration: 3000 });
      }),
    );
  }

  adjustStock(id: string, payload: StockAdjustmentPayload): Observable<InventoryItem> {
    const cleanPayload: StockAdjustmentPayload = {
      delta: Math.trunc(payload.delta),
      reason: payload.reason,
      note: payload.note?.trim().slice(0, 200),
    };
    return this.http
      .patch<InventoryItem>(`${this.apiUrl}/${encodeURIComponent(id)}/adjust`, cleanPayload)
      .pipe(
        tap(() => {
          this.snackBar.open('Stock adjusted successfully', 'Close', { duration: 3000 });
        }),
      );
  }

  getStockHistory(id: string): Observable<StockAdjustment[]> {
    return this.http.get<StockAdjustment[]>(`${this.apiUrl}/${encodeURIComponent(id)}/history`);
  }
}
