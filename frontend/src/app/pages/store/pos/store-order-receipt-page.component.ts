import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { OrderDetail } from '../../../core/models/order.model';
import { StoreSetting } from '../../../core/models/store-setting.model';
import { LanguageService } from '../../../core/services/language.service';
import { OrderService } from '../../../core/services/order.service';
import { StoreSettingService } from '../../../core/services/store-setting.service';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';

@Component({
  selector: 'app-store-order-receipt-page',
  standalone: true,
  imports: [StatusBadgeComponent, TranslatePipe, UiButtonComponent],
  templateUrl: './store-order-receipt-page.component.html',
  styleUrl: './store-order-receipt-page.component.css'
})
export class StoreOrderReceiptPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly storeSettingService = inject(StoreSettingService);
  private readonly languageService = inject(LanguageService);

  readonly order = signal<OrderDetail | null>(null);
  readonly settings = signal<StoreSetting | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('receiptMissingOrderId'));
      return;
    }

    this.isLoading.set(true);
    this.orderService.getOrder(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.isLoading.set(false);
        this.loadSettings();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readReceiptError(error));
        this.isLoading.set(false);
      }
    });
  }

  get remainingAmount(): number {
    const order = this.order();
    return order ? Math.max(order.totalAmount - order.paidAmount, 0) : 0;
  }

  back(): void {
    this.router.navigate(['/store/pos']);
  }

  print(): void {
    window.print();
  }

  private loadSettings(): void {
    this.storeSettingService.getSettings().subscribe({
      next: (settings) => this.settings.set(settings),
      error: () => this.settings.set(null)
    });
  }

  private readReceiptError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 404) return this.languageService.translate('receiptOrderNotFound');
      if (error.status === 403) return this.languageService.translate('receiptForbidden');
      if (error.status === 0) return this.languageService.translate('apiUnavailable');
      if (error.error?.message) return error.error.message;
    }
    return this.languageService.translate('genericError');
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    if (status === 'Completed' || status === 'Approved' || status === 'NotRequired') return 'success';
    if (status === 'Cancelled' || status === 'Rejected') return 'danger';
    if (status === 'Pending' || status === 'PendingDoctorApproval') return 'warning';
    return 'info';
  }

  receiptTitle(order: OrderDetail): string {
    if (order.status === 'Completed') {
      return this.languageService.translate('salesReceipt');
    }

    return this.languageService.translate('draftReceipt');
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '-';
  }
}
