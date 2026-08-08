import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Category,
  CategoryCreateRequest,
  CategoryQueryRequest,
  CategoryUpdateRequest
} from '../models/category.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/categories';

  getCategories(query: CategoryQueryRequest = {}): Observable<PagedResult<Category>> {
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

    return this.http.get<PagedResult<Category>>(this.endpoint, { params });
  }

  getCategory(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.endpoint}/${id}`);
  }

  createCategory(request: CategoryCreateRequest): Observable<Category> {
    return this.http.post<Category>(this.endpoint, request);
  }

  updateCategory(id: string, request: CategoryUpdateRequest): Observable<Category> {
    return this.http.put<Category>(`${this.endpoint}/${id}`, request);
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
