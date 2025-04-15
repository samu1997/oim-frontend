import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly apiUrl = `${environment.apiUrl}`;

  constructor(private readonly http: HttpClient) {}

  // Inventory methods
  getAllInventory(): Observable<any> {
    return this.http.get(`${this.apiUrl}/inventory`);
  }

  getInventoryById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/inventory/${id}`);
  }
  createInventory(inventory: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/inventory`, inventory);
  }
  updateInventory(id: number, inventory: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/inventory/${id}`, inventory);
  }
  deleteInventory(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/inventory/${id}`);
  }
}
