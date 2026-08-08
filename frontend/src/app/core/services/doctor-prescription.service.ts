import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  DoctorPrescriptionDetail,
  DoctorPrescriptionListItem,
  DoctorPrescriptionQueryRequest,
  DoctorPrescriptionReviewRequest
} from '../models/doctor-prescription.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class DoctorPrescriptionService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/doctor/prescriptions';

  getPending(query: DoctorPrescriptionQueryRequest = {}): Observable<PagedResult<DoctorPrescriptionListItem>> {
    let params = new HttpParams();
    if (query.keyword) params = params.set('keyword', query.keyword);
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    return this.http.get<PagedResult<DoctorPrescriptionListItem>>(`${this.endpoint}/pending`, { params });
  }

  getDetail(id: string): Observable<DoctorPrescriptionDetail> {
    return this.http.get<DoctorPrescriptionDetail>(`${this.endpoint}/${id}`);
  }

  approve(id: string, request: DoctorPrescriptionReviewRequest): Observable<DoctorPrescriptionDetail> {
    return this.http.post<DoctorPrescriptionDetail>(`${this.endpoint}/${id}/approve`, request);
  }

  reject(id: string, request: DoctorPrescriptionReviewRequest): Observable<DoctorPrescriptionDetail> {
    return this.http.post<DoctorPrescriptionDetail>(`${this.endpoint}/${id}/reject`, request);
  }
}
