import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { OrdersSummary, RevenueByDay, RevenueSummary, TopProduct } from '../../../core/models/report.model';
import { LanguageService } from '../../../core/services/language.service';
import { ReportService } from '../../../core/services/report.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

interface CountRow {
  status: string;
  count: number;
}

@Component({
  selector: 'app-store-reports-page',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-reports-page.component.html',
  styleUrl: './store-reports-page.component.css'
})
export class StoreReportsPageComponent implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly languageService = inject(LanguageService);

  readonly summary = signal<RevenueSummary | null>(null);
  readonly revenueByDay = signal<RevenueByDay[]>([]);
  readonly topProducts = signal<TopProduct[]>([]);
  readonly ordersSummary = signal<OrdersSummary | null>(null);
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly top = signal(10);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const query = {
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined
    };

    forkJoin({
      summary: this.reportService.getRevenueSummary(query),
      revenueByDay: this.reportService.getRevenueByDay(query),
      topProducts: this.reportService.getTopProducts(query, this.top()),
      ordersSummary: this.reportService.getOrdersSummary(query)
    }).subscribe({
      next: (result) => {
        this.summary.set(result.summary);
        this.revenueByDay.set(result.revenueByDay);
        this.topProducts.set(result.topProducts);
        this.ordersSummary.set(result.ordersSummary);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  applyFilters(): void {
    this.loadReports();
  }

  resetFilters(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.top.set(10);
    this.loadReports();
  }

  orderStatusRows(): CountRow[] {
    return this.toRows(this.ordersSummary()?.ordersByStatus, ['Draft', 'Pending', 'Completed', 'Cancelled']);
  }

  prescriptionStatusRows(): CountRow[] {
    return this.toRows(this.ordersSummary()?.ordersByPrescriptionReviewStatus, ['NotRequired', 'PendingDoctorApproval', 'Approved', 'Rejected']);
  }

  maxDailyRevenue(): number {
    return Math.max(...this.revenueByDay().map((item) => item.totalRevenue), 0);
  }

  revenuePercent(value: number): number {
    const max = this.maxDailyRevenue();
    return max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): StatusTone {
    if (status === 'Completed' || status === 'Approved' || status === 'NotRequired') return 'success';
    if (status === 'Pending' || status === 'PendingDoctorApproval') return 'warning';
    if (status === 'Cancelled' || status === 'Rejected') return 'danger';
    return 'neutral';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(new Date(value)) : '-';
  }

  private toRows(source: Record<string, number> | undefined, statuses: string[]): CountRow[] {
    const values = source ?? {};
    return statuses.map((status) => ({ status, count: values[status] ?? 0 }));
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return this.languageService.translate('noPermission');
      if (error.status === 404) return this.languageService.translate('notFound');
      if (typeof error.error === 'string' && error.error.trim()) return error.error;
      if (error.error?.message) return error.error.message;
      if (error.status === 0) return this.languageService.translate('apiUnavailable');
    }
    return this.languageService.translate('genericError');
  }
}
