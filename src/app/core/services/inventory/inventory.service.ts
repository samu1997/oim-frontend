import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { InventoryItem, InventoryFilter } from '../../models/inventory.model';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private readonly apiUrl = `${environment.apiUrl}/inventory`;

  constructor(private http: HttpClient) {}

  getInventoryItems(filter?: InventoryFilter): Observable<InventoryItem[]> {
    let params = new HttpParams();

    if (filter) {
      if (filter.search) {
        params = params.set('search', filter.search);
      }
      if (filter.category) {
        params = params.set('category', filter.category);
      }
      if (filter.status) {
        params = params.set('status', filter.status);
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
}
