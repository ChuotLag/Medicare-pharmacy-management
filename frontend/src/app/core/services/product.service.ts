import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Product,
  ProductCreateRequest,
  ProductQueryRequest,
  ProductUpdateRequest
} from '../models/product.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/products';

  getProducts(query: ProductQueryRequest = {}): Observable<PagedResult<Product>> {
    let params = new HttpParams();

    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }

    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }

    if (query.isActive !== undefined) {
      params = params.set('isActive', query.isActive);
    }

    if (query.isPrescriptionRequired !== undefined) {
      params = params.set('isPrescriptionRequired', query.isPrescriptionRequired);
    }

    if (query.page) {
      params = params.set('page', query.page);
    }

    if (query.pageSize) {
      params = params.set('pageSize', query.pageSize);
    }

    return this.http.get<PagedResult<Product>>(this.endpoint, { params });
  }

  getProduct(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.endpoint}/${id}`);
  }

  getProductByBarcode(barcode: string): Observable<Product> {
    return this.http.get<Product>(`${this.endpoint}/by-barcode/${encodeURIComponent(barcode)}`);
  }

  createProduct(request: ProductCreateRequest): Observable<Product> {
    return this.http.post<Product>(this.endpoint, request);
  }

  updateProduct(id: string, request: ProductUpdateRequest): Observable<Product> {
    return this.http.put<Product>(`${this.endpoint}/${id}`, request);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
