import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { InventoryItem, InventoryFilter } from '../../models/inventory.model';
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

  getInventoryItems(filter?: InventoryFilter): Observable<InventoryItem[]> {
    let params = new HttpParams();

    if (filter) {
      if (typeof filter.search === 'string' && filter.search.trim().length > 0) {
        params = params.set('search', filter.search.trim().slice(0, 100));
      }
      if (typeof filter.category === 'string' && filter.category.trim().length > 0) {
        params = params.set('category', filter.category.trim());
      }
      if (filter.status) {
        params = params.set('status', filter.status);
      }
      if (typeof filter.page === 'number' && Number.isInteger(filter.page) && filter.page >= 1) {
        params = params.set('page', String(filter.page));
      }
      if (typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit >= 1) {
        const clampedLimit = Math.min(100, Math.max(1, Math.floor(filter.limit)));
        params = params.set('limit', String(clampedLimit));
      }
    }

    return this.http.get<InventoryItem[]>(this.apiUrl, { params });
  }

  getInventoryItem(id: string): Observable<InventoryItem> {
    return this.http.get<InventoryItem>(`${this.apiUrl}/${id}`);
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

    return this.http.post<InventoryItem>(this.apiUrl, payload).pipe(
      tap(() => {
        this.snackBar.open('Inventory item created successfully', 'Close', { duration: 3000 });
      }),
    );
  }
}
