import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environments';
import { InventoryItem } from '../../models/inventory.model';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(InventoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getInventoryItems() sends page, clamped limit <= 100, capped search <= 100, and omits empty params', () => {
    service
      .getInventoryItems({
        page: 2,
        limit: 150,
        search: 'x'.repeat(120),
        category: '',
      })
      .subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.apiUrl}/inventory`);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('100');
    expect(req.request.params.get('search')?.length).toBe(100);
    expect(req.request.params.has('category')).toBe(false);
    req.flush([]);
  });

  it('createInventoryItem() strips status and _id from payload', () => {
    const dirtyPayload = {
      _id: 'bad-id',
      status: 'available',
      name: 'Pen',
      description: 'Blue ink',
      category: 'Stationery',
      quantity: 10,
      availableQuantity: 10,
      unit: 'pcs',
    } as Partial<InventoryItem>;

    service.createInventoryItem(dirtyPayload).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).not.toHaveProperty('_id');
    expect(req.request.body).not.toHaveProperty('status');
    expect(req.request.body.name).toBe('Pen');
    req.flush({});
  });
});
