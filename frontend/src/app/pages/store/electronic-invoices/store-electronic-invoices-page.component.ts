import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

import {
  ElectronicInvoice,
  ElectronicInvoiceCreateRequest,
  ElectronicInvoiceDetail,
  ElectronicInvoiceStatus,
  ElectronicInvoiceUpdateRequest
} from '../../../core/models/electronic-invoice.model';
import { Order } from '../../../core/models/order.model';
import { TokenService } from '../../../core/auth/token.service';
import { ElectronicInvoiceService } from '../../../core/services/electronic-invoice.service';
import { LanguageService } from '../../../core/services/language.service';
import { OrderService } from '../../../core/services/order.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type InvoiceFormMode = 'create' | 'edit';
type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'app-store-electronic-invoices-page',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-electronic-invoices-page.component.html',
  styleUrl: './store-electronic-invoices-page.component.css'
})
export class StoreElectronicInvoicesPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly invoiceService = inject(ElectronicInvoiceService);
  private readonly orderService = inject(OrderService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly invoices = signal<ElectronicInvoice[]>([]);
  readonly completedOrders = signal<Order[]>([]);
  readonly pendingInvoiceOrders = signal<Order[]>([]);
  readonly selectedInvoice = signal<ElectronicInvoiceDetail | null>(null);
  readonly selectedLookupOrder = signal<Order | null>(null);
  readonly keyword = signal('');
  readonly statusFilter = signal('');
  readonly dateFrom = signal('');
  readonly dateTo = signal('');
  readonly lookupOrderId = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isOrdersLoading = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<InvoiceFormMode>('create');
  readonly editingInvoiceId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly successMessage = signal('');
  readonly lookupMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    orderId: ['', Validators.required],
    invoiceNumber: ['', Validators.required],
    invoiceCode: [''],
    providerName: ['', Validators.required],
    invoiceUrl: [''],
    issuedAt: [''],
    status: ['Issued' as ElectronicInvoiceStatus, Validators.required],
    rawResponseJson: ['']
  });

  get canManage(): boolean {
    return this.tokenService.currentUser()?.role === 'StoreOwner';
  }

  ngOnInit(): void {
    this.loadInvoices();
    this.loadCompletedOrders();
  }

  loadInvoices(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.invoiceService.getInvoices({
      keyword: this.keyword().trim() || undefined,
      status: this.statusFilter() || undefined,
      dateFrom: this.dateFrom() || undefined,
      dateTo: this.dateTo() || undefined,
      page: this.page(),
      pageSize: this.pageSize()
    }).subscribe({
      next: (result) => {
        this.invoices.set(result.items);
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

  loadCompletedOrders(): void {
    this.isOrdersLoading.set(true);
    this.lookupMessage.set('');
    this.orderService.getOrders({ status: 'Completed', page: 1, pageSize: 100 }).subscribe({
      next: (result) => {
        this.completedOrders.set(result.items);
        this.loadPendingInvoiceOrders(result.items);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isOrdersLoading.set(false);
      }
    });
  }

  search(): void {
    this.loadInvoices(1);
  }

  openCreate(): void {
    if (!this.canManage) return;
    this.openCreateForOrder(null);
  }

  openCreateForOrder(order: Order | null): void {
    if (!this.canManage) return;
    this.formMode.set('create');
    this.editingInvoiceId.set(null);
    const orderCode = order?.orderCode ?? '';
    this.form.reset({
      orderId: order?.id ?? '',
      invoiceNumber: orderCode ? `HD-${orderCode}` : '',
      invoiceCode: orderCode ? `INV-${orderCode}` : '',
      providerName: 'MediCare E-Invoice Demo',
      invoiceUrl: '',
      issuedAt: this.toInputDateTime(new Date().toISOString()),
      status: 'Issued',
      rawResponseJson: ''
    });
    this.form.controls.orderId.enable();
    this.formErrorMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(invoice: ElectronicInvoice): void {
    if (!this.canManage) return;
    this.invoiceService.getInvoice(invoice.id).subscribe({
      next: (detail) => {
        this.formMode.set('edit');
        this.editingInvoiceId.set(detail.id);
        this.form.reset({
          orderId: detail.orderId,
          invoiceNumber: detail.invoiceNumber,
          invoiceCode: detail.invoiceCode ?? '',
          providerName: detail.providerName ?? '',
          invoiceUrl: detail.invoiceUrl ?? '',
          issuedAt: this.toInputDateTime(detail.issuedAt),
          status: detail.status,
          rawResponseJson: detail.rawResponseJson ?? ''
        });
        this.form.controls.orderId.disable();
        this.formErrorMessage.set('');
        this.isFormOpen.set(true);
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingInvoiceId.set(null);
    this.formErrorMessage.set('');
    this.form.controls.orderId.enable();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formErrorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateInvoice();
      return;
    }

    this.invoiceService.createInvoice(this.buildCreateRequest()).subscribe({
      next: (detail) => {
        this.afterSave(this.languageService.translate('createInvoiceSuccess'));
        this.selectedInvoice.set(detail);
      },
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  selectInvoice(invoice: ElectronicInvoice): void {
    if (this.selectedInvoice()?.id === invoice.id) {
      this.closeDetail();
      return;
    }

    this.invoiceService.getInvoice(invoice.id).subscribe({
      next: (detail) => this.selectedInvoice.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  lookupByOrder(): void {
    if (!this.lookupOrderId()) {
      return;
    }

    this.invoiceService.getInvoiceByOrder(this.lookupOrderId()).subscribe({
      next: (detail) => {
        this.selectedInvoice.set(detail);
        this.selectedLookupOrder.set(null);
        this.lookupMessage.set('');
        this.successMessage.set(this.languageService.translate('invoiceLookupSuccess'));
      },
      error: (error: unknown) => {
        if (this.isNotFound(error)) {
          const order = this.completedOrders().find((item) => item.id === this.lookupOrderId()) ?? null;
          this.selectedLookupOrder.set(order);
          this.selectedInvoice.set(null);
          this.lookupMessage.set(this.languageService.translate('orderHasNoElectronicInvoice'));
          return;
        }

        this.errorMessage.set(this.readError(error));
      }
    });
  }

  closeDetail(): void {
    this.selectedInvoice.set(null);
  }

  openInvoiceUrl(url: string | null): void {
    if (!url) {
      return;
    }

    if (!this.isValidInvoiceUrl(url)) {
      this.errorMessage.set(this.languageService.translate('invalidInvoiceUrl'));
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  isValidInvoiceUrl(url: string | null): boolean {
    return !!url && /^https?:\/\//i.test(url.trim());
  }

  cancelInvoice(invoice: ElectronicInvoice): void {
    if (!this.canManage) return;
    const reason = prompt(this.languageService.translate('cancelInvoiceReasonPrompt'));
    if (reason === null) {
      return;
    }

    this.invoiceService.cancelInvoice(invoice.id, { reason: reason.trim() || null }).subscribe({
      next: (detail) => {
        this.successMessage.set(this.languageService.translate('cancelInvoiceSuccess'));
        this.selectedInvoice.set(detail);
        this.loadInvoices();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  previousPage(): void {
    if (this.page() > 1) {
      this.loadInvoices(this.page() - 1);
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.loadInvoices(this.page() + 1);
    }
  }

  statusLabel(status: string): string {
    if (status === 'Draft') {
      return this.languageService.translate('invoiceDraft');
    }

    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): StatusTone {
    if (status === 'Issued') return 'success';
    if (status === 'Cancelled') return 'danger';
    if (status === 'Draft') return 'neutral';
    return 'info';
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

  private updateInvoice(): void {
    const id = this.editingInvoiceId();
    if (!id) {
      this.isSaving.set(false);
      return;
    }

    this.invoiceService.updateInvoice(id, this.buildUpdateRequest()).subscribe({
      next: (detail) => {
        this.afterSave(this.languageService.translate('updateInvoiceSuccess'));
        this.selectedInvoice.set(detail);
      },
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  private afterSave(message: string): void {
    this.successMessage.set(message);
    this.isSaving.set(false);
    this.closeForm();
    this.loadInvoices();
    this.loadCompletedOrders();
  }

  private buildCreateRequest(): ElectronicInvoiceCreateRequest {
    const raw = this.form.getRawValue();
    return {
      orderId: raw.orderId,
      invoiceNumber: raw.invoiceNumber.trim(),
      invoiceCode: this.optional(raw.invoiceCode),
      providerName: raw.providerName.trim(),
      invoiceUrl: this.optional(raw.invoiceUrl),
      issuedAt: this.toIsoOrNull(raw.issuedAt),
      status: raw.status || 'Issued',
      rawResponseJson: this.optional(raw.rawResponseJson)
    };
  }

  private buildUpdateRequest(): ElectronicInvoiceUpdateRequest {
    const raw = this.form.getRawValue();
    return {
      invoiceNumber: raw.invoiceNumber.trim(),
      invoiceCode: this.optional(raw.invoiceCode),
      providerName: raw.providerName.trim(),
      invoiceUrl: this.optional(raw.invoiceUrl),
      issuedAt: this.toIsoOrNull(raw.issuedAt),
      status: raw.status || 'Issued',
      rawResponseJson: this.optional(raw.rawResponseJson)
    };
  }

  private optional(value: string | null | undefined): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed ? trimmed : null;
  }

  private toIsoOrNull(value: string): string | null {
    return value ? new Date(value).toISOString() : null;
  }

  private toInputDateTime(value: string | null): string {
    if (!value) return '';
    const date = new Date(value);
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
  }

  private loadPendingInvoiceOrders(orders: Order[]): void {
    if (orders.length === 0) {
      this.pendingInvoiceOrders.set([]);
      this.isOrdersLoading.set(false);
      return;
    }

    const lookups = orders.map((order) =>
      this.invoiceService.getInvoiceByOrder(order.id).pipe(
        catchError((error: unknown) => {
          if (this.isNotFound(error)) {
            return of(null);
          }

          return of({ error });
        })
      )
    );

    forkJoin(lookups).subscribe((results) => {
      const unexpectedError = results.find((result): result is { error: unknown } =>
        !!result && typeof result === 'object' && 'error' in result
      );

      if (unexpectedError) {
        this.errorMessage.set(this.readError(unexpectedError.error));
      }

      const pending = orders.filter((_, index) => results[index] === null);
      this.pendingInvoiceOrders.set(pending);
      this.isOrdersLoading.set(false);
    });
  }

  private isNotFound(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 404;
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
