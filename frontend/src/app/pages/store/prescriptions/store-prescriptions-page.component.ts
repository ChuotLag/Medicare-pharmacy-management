import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Order, OrderDetail, OrderStatus, PrescriptionReviewStatus } from '../../../core/models/order.model';
import { LanguageService } from '../../../core/services/language.service';
import { StorePrescriptionService } from '../../../core/services/store-prescription.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'app-store-prescriptions-page',
  standalone: true,
  imports: [FormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-prescriptions-page.component.html',
  styleUrl: './store-prescriptions-page.component.css'
})
export class StorePrescriptionsPageComponent implements OnInit {
  private readonly prescriptionService = inject(StorePrescriptionService);
  private readonly languageService = inject(LanguageService);

  readonly orders = signal<Order[]>([]);
  readonly selectedOrder = signal<OrderDetail | null>(null);
  readonly keyword = signal('');
  readonly orderStatus = signal('');
  readonly reviewStatus = signal<PrescriptionReviewStatus | ''>('PendingDoctorApproval');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadPrescriptions();
  }

  loadPrescriptions(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.prescriptionService.getPrescriptions({
      keyword: this.keyword().trim() || undefined,
      status: this.orderStatus() || undefined,
      prescriptionReviewStatus: this.reviewStatus() || undefined,
      page: this.page(),
      pageSize: this.pageSize()
    }).subscribe({
      next: (result) => {
        const items = this.reviewStatus() ? result.items : result.items.filter((order) => order.prescriptionReviewStatus !== 'NotRequired');
        this.orders.set(items);
        this.page.set(result.page);
        this.pageSize.set(result.pageSize);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(result.totalPages);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  search(): void {
    this.loadPrescriptions(1);
  }

  selectOrder(order: Order): void {
    if (this.selectedOrder()?.id === order.id) {
      this.closeDetail();
      return;
    }

    this.prescriptionService.getPrescriptionOrder(order.id).subscribe({
      next: (detail) => this.selectedOrder.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedOrder.set(null);
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): StatusTone {
    if (status === 'Approved' || status === 'Completed') return 'success';
    if (status === 'PendingDoctorApproval' || status === 'Pending') return 'warning';
    if (status === 'Rejected' || status === 'Cancelled') return 'danger';
    if (status === 'NotRequired') return 'neutral';
    return 'info';
  }

  reviewMessage(status: PrescriptionReviewStatus): string {
    if (status === 'PendingDoctorApproval') return this.languageService.translate('prescriptionPendingMessage');
    if (status === 'Approved') return this.languageService.translate('prescriptionApprovedMessage');
    if (status === 'Rejected') return this.languageService.translate('prescriptionRejectedMessage');
    return this.languageService.translate('prescriptionNotRequiredMessage');
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(new Date(value)) : '-';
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
