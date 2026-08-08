import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Order,
  OrderCreateRequest,
  OrderDetail,
  OrderQueryRequest,
  OrderSubmitResponse,
  OrderUpdateRequest
} from '../models/order.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/orders';

  getOrders(query: OrderQueryRequest = {}): Observable<PagedResult<Order>> {
    let params = new HttpParams();
    if (query.keyword) params = params.set('keyword', query.keyword);
    if (query.status) params = params.set('status', query.status);
    if (query.prescriptionReviewStatus) params = params.set('prescriptionReviewStatus', query.prescriptionReviewStatus);
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    return this.http.get<PagedResult<Order>>(this.endpoint, { params });
  }

  getOrder(id: string): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(`${this.endpoint}/${id}`);
  }

  createOrder(request: OrderCreateRequest): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(this.endpoint, request);
  }

  updateOrder(id: string, request: OrderUpdateRequest): Observable<OrderDetail> {
    return this.http.put<OrderDetail>(`${this.endpoint}/${id}`, request);
  }

  submitOrder(id: string): Observable<OrderSubmitResponse> {
    return this.http.post<OrderSubmitResponse>(`${this.endpoint}/${id}/submit`, {});
  }

  completeOrder(id: string, paidAmount: number): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(`${this.endpoint}/${id}/complete`, { paidAmount });
  }

  cancelOrder(id: string, reason: string | null = null): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(`${this.endpoint}/${id}/cancel`, { reason });
  }
}
