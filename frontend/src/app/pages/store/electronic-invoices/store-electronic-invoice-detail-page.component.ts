import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ElectronicInvoiceDetail } from '../../../core/models/electronic-invoice.model';
import { ElectronicInvoiceService } from '../../../core/services/electronic-invoice.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-electronic-invoice-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="Store" [title]="'electronicInvoices' | translate" [description]="'invoiceDetail' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingInvoices' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (invoice(); as item) {
        <app-ui-card [title]="item.invoiceNumber" [subtitle]="item.orderCode" icon="receipt">
          <div class="detail-card-grid">
            <div class="detail-field"><span>{{ 'invoiceCode' | translate }}</span><strong>{{ item.invoiceCode || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'providerName' | translate }}</span><strong>{{ item.providerName || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'invoiceUrl' | translate }}</span><strong>{{ item.invoiceUrl || ('missingInvoiceLookupUrl' | translate) }}</strong></div>
            <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="statusLabel(item.status)" [tone]="statusTone(item.status)" /></div>
            <div class="detail-field"><span>{{ 'customers' | translate }}</span><strong>{{ item.customerName || ('walkInCustomer' | translate) }}</strong></div>
            <div class="detail-field"><span>{{ 'totalAmount' | translate }}</span><strong>{{ formatMoney(item.totalAmount) }}</strong></div>
            <div class="detail-field"><span>{{ 'paidAmount' | translate }}</span><strong>{{ formatMoney(item.paidAmount) }}</strong></div>
            <div class="detail-field"><span>{{ 'issuedDate' | translate }}</span><strong>{{ formatDate(item.issuedAt) }}</strong></div>
          </div>
        </app-ui-card>
        <app-ui-card [title]="'orderItems' | translate" icon="list_alt">
          @for (line of item.items; track line.id) {
            <div class="detail-field state compact"><span>{{ line.productName }} x {{ line.quantity }}</span><strong>{{ formatMoney(line.totalPrice) }}</strong></div>
          }
        </app-ui-card>
      }
    </div>
  `
})
export class StoreElectronicInvoiceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly invoiceService = inject(ElectronicInvoiceService);
  private readonly languageService = inject(LanguageService);

  readonly invoice = signal<ElectronicInvoiceDetail | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.invoiceService.getInvoice(id).subscribe({
      next: (invoice) => {
        this.invoice.set(invoice);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.languageService.translate('genericError'));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/store/electronic-invoices']);
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    if (status === 'Issued') return 'success';
    if (status === 'Cancelled') return 'danger';
    return 'info';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-';
  }
}
