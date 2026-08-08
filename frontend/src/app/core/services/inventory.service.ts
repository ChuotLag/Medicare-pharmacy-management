import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  InventoryAlert,
  InventoryBatch,
  InventoryBatchCreateRequest,
  InventoryBatchQueryRequest,
  InventoryBatchUpdateRequest
} from '../models/inventory.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/inventory';

  getInventory(query: InventoryBatchQueryRequest = {}): Observable<PagedResult<InventoryBatch>> {
    let params = new HttpParams();

    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }

    if (query.productId) {
      params = params.set('productId', query.productId);
    }

    if (query.isActive !== undefined) {
      params = params.set('isActive', query.isActive);
    }

    if (query.stockStatus) {
      params = params.set('stockStatus', query.stockStatus);
    }

    if (query.page) {
      params = params.set('page', query.page);
    }

    if (query.pageSize) {
      params = params.set('pageSize', query.pageSize);
    }

    return this.http.get<PagedResult<InventoryBatch>>(this.endpoint, { params });
  }

  getInventoryBatch(id: string): Observable<InventoryBatch> {
    return this.http.get<InventoryBatch>(`${this.endpoint}/${id}`);
  }

  createInventoryBatch(request: InventoryBatchCreateRequest): Observable<InventoryBatch> {
    return this.http.post<InventoryBatch>(this.endpoint, request);
  }

  updateInventoryBatch(id: string, request: InventoryBatchUpdateRequest): Observable<InventoryBatch> {
    return this.http.put<InventoryBatch>(`${this.endpoint}/${id}`, request);
  }

  deleteInventoryBatch(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  getLowStock(): Observable<InventoryAlert[]> {
    return this.http.get<InventoryAlert[]>(`${this.endpoint}/low-stock`);
  }

  getNearExpiry(days = 60): Observable<InventoryAlert[]> {
    const params = new HttpParams().set('days', days);
    return this.http.get<InventoryAlert[]>(`${this.endpoint}/near-expiry`, { params });
  }
}
