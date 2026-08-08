import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { AdminStore, AdminStoreCreateRequest, AdminStoreCreateResponse } from '../models/admin-store.model';

@Injectable({ providedIn: 'root' })
export class AdminStoreService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/admin/stores';

  getStores(): Observable<AdminStore[]> {
    return this.http.get<AdminStore[]>(this.endpoint);
  }

  getStore(id: string): Observable<AdminStore> {
    return this.http.get<AdminStore>(`${this.endpoint}/${id}`);
  }

  createStore(request: AdminStoreCreateRequest): Observable<AdminStoreCreateResponse> {
    return this.http.post<AdminStoreCreateResponse>(this.endpoint, request);
  }
}
