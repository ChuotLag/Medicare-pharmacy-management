import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AdminDoctor,
  AdminDoctorCreateRequest,
  AdminDoctorQueryRequest,
  AdminDoctorUpdateRequest
} from '../models/admin-doctor.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class AdminDoctorService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/admin/doctors';

  getDoctors(query: AdminDoctorQueryRequest = {}): Observable<PagedResult<AdminDoctor>> {
    let params = new HttpParams();

    if (query.keyword) {
      params = params.set('keyword', query.keyword);
    }

    if (query.page) {
      params = params.set('page', query.page);
    }

    if (query.pageSize) {
      params = params.set('pageSize', query.pageSize);
    }

    return this.http.get<PagedResult<AdminDoctor>>(this.endpoint, { params });
  }

  getDoctor(id: string): Observable<AdminDoctor> {
    return this.http.get<AdminDoctor>(`${this.endpoint}/${id}`);
  }

  createDoctor(request: AdminDoctorCreateRequest): Observable<AdminDoctor> {
    return this.http.post<AdminDoctor>(this.endpoint, request);
  }

  updateDoctor(id: string, request: AdminDoctorUpdateRequest): Observable<AdminDoctor> {
    return this.http.put<AdminDoctor>(`${this.endpoint}/${id}`, request);
  }
}
