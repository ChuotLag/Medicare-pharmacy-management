import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Customer,
  CustomerCreateRequest,
  CustomerDetail,
  CustomerOrderHistory,
  CustomerQueryRequest,
  CustomerUpdateRequest
} from '../models/customer.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/customers';

  getCustomers(query: CustomerQueryRequest = {}): Observable<PagedResult<Customer>> {
    let params = new HttpParams();

    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }

    if (query.isActive !== undefined) {
      params = params.set('isActive', query.isActive);
    }

    if (query.page) {
      params = params.set('page', query.page);
    }

    if (query.pageSize) {
      params = params.set('pageSize', query.pageSize);
    }

    return this.http.get<PagedResult<Customer>>(this.endpoint, { params });
  }

  getCustomer(id: string): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${this.endpoint}/${id}`);
  }

  createCustomer(request: CustomerCreateRequest): Observable<Customer> {
    return this.http.post<Customer>(this.endpoint, request);
  }

  updateCustomer(id: string, request: CustomerUpdateRequest): Observable<Customer> {
    return this.http.put<Customer>(`${this.endpoint}/${id}`, request);
  }

  deleteCustomer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  getCustomerOrders(id: string, page = 1, pageSize = 20): Observable<PagedResult<CustomerOrderHistory>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResult<CustomerOrderHistory>>(`${this.endpoint}/${id}/orders`, { params });
  }
}
