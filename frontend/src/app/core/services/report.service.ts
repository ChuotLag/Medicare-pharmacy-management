import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { OrdersSummary, ReportQueryRequest, RevenueByDay, RevenueSummary, TopProduct } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/reports';

  getRevenueSummary(query: ReportQueryRequest = {}): Observable<RevenueSummary> {
    return this.http.get<RevenueSummary>(`${this.endpoint}/revenue-summary`, { params: this.buildParams(query) });
  }

  getRevenueByDay(query: ReportQueryRequest = {}): Observable<RevenueByDay[]> {
    return this.http.get<RevenueByDay[]>(`${this.endpoint}/revenue-by-day`, { params: this.buildParams(query) });
  }

  getTopProducts(query: ReportQueryRequest = {}, top = 10): Observable<TopProduct[]> {
    return this.http.get<TopProduct[]>(`${this.endpoint}/top-products`, {
      params: this.buildParams(query).set('top', top)
    });
  }

  getOrdersSummary(query: ReportQueryRequest = {}): Observable<OrdersSummary> {
    return this.http.get<OrdersSummary>(`${this.endpoint}/orders-summary`, { params: this.buildParams(query) });
  }

  private buildParams(query: ReportQueryRequest): HttpParams {
    let params = new HttpParams();
    if (query.fromDate) params = params.set('fromDate', query.fromDate);
    if (query.toDate) params = params.set('toDate', query.toDate);
    return params;
  }
}
