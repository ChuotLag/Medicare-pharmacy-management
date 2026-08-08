import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ElectronicInvoice,
  ElectronicInvoiceCancelRequest,
  ElectronicInvoiceCreateRequest,
  ElectronicInvoiceDetail,
  ElectronicInvoiceQueryRequest,
  ElectronicInvoiceUpdateRequest
} from '../models/electronic-invoice.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class ElectronicInvoiceService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/electronic-invoices';

  getInvoices(query: ElectronicInvoiceQueryRequest = {}): Observable<PagedResult<ElectronicInvoice>> {
    let params = new HttpParams();
    if (query.keyword) params = params.set('keyword', query.keyword);
    if (query.status) params = params.set('status', query.status);
    if (query.dateFrom) params = params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params = params.set('dateTo', query.dateTo);
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    return this.http.get<PagedResult<ElectronicInvoice>>(this.endpoint, { params });
  }

  getInvoice(id: string): Observable<ElectronicInvoiceDetail> {
    return this.http.get<ElectronicInvoiceDetail>(`${this.endpoint}/${id}`);
  }

  createInvoice(request: ElectronicInvoiceCreateRequest): Observable<ElectronicInvoiceDetail> {
    return this.http.post<ElectronicInvoiceDetail>(this.endpoint, request);
  }

  updateInvoice(id: string, request: ElectronicInvoiceUpdateRequest): Observable<ElectronicInvoiceDetail> {
    return this.http.put<ElectronicInvoiceDetail>(`${this.endpoint}/${id}`, request);
  }

  cancelInvoice(id: string, request: ElectronicInvoiceCancelRequest): Observable<ElectronicInvoiceDetail> {
    return this.http.post<ElectronicInvoiceDetail>(`${this.endpoint}/${id}/cancel`, request);
  }

  getInvoiceByOrder(orderId: string): Observable<ElectronicInvoiceDetail> {
    return this.http.get<ElectronicInvoiceDetail>(`/api/store/orders/${orderId}/electronic-invoice`);
  }
}
