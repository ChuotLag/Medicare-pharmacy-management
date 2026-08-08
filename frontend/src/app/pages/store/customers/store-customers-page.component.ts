import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TokenService } from '../../../core/auth/token.service';
import {
  Customer,
  CustomerCreateRequest,
  CustomerDetail,
  CustomerOrderHistory,
  CustomerUpdateRequest
} from '../../../core/models/customer.model';
import { CustomerService } from '../../../core/services/customer.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type CustomerFormMode = 'create' | 'edit';
type ActiveFilter = 'all' | 'active' | 'inactive';

@Component({
  selector: 'app-store-customers-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-customers-page.component.html',
  styleUrl: './store-customers-page.component.css'
})
export class StoreCustomersPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly customers = signal<Customer[]>([]);
  readonly selectedCustomer = signal<CustomerDetail | null>(null);
  readonly customerOrders = signal<CustomerOrderHistory[]>([]);
  readonly keyword = signal('');
  readonly activeFilter = signal<ActiveFilter>('active');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly orderPage = signal(1);
  readonly orderTotalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isOrdersLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<CustomerFormMode>('create');
  readonly editingCustomerId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    address: [''],
    note: [''],
    isActive: [true]
  });

  get canManage(): boolean {
    return this.tokenService.currentUser()?.role === 'StoreOwner';
  }

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.customerService
      .getCustomers({
        keyword: this.keyword().trim() || undefined,
        isActive: this.toActiveBoolean(),
        page: this.page(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (result) => {
          this.customers.set(result.items);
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
    this.loadCustomers(1);
  }

  openCreate(): void {
    if (!this.canManage) {
      return;
    }

    this.formMode.set('create');
    this.editingCustomerId.set(null);
    this.form.reset({ fullName: '', phoneNumber: '', address: '', note: '', isActive: true });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(customer: Customer): void {
    if (!this.canManage) {
      return;
    }

    this.formMode.set('edit');
    this.editingCustomerId.set(customer.id);
    this.form.reset({
      fullName: customer.fullName,
      phoneNumber: customer.phoneNumber,
      address: customer.address ?? '',
      note: customer.note ?? '',
      isActive: customer.isActive
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingCustomerId.set(null);
    this.formErrorMessage.set('');
    this.form.reset({ fullName: '', phoneNumber: '', address: '', note: '', isActive: true });
  }

  selectCustomer(customer: Customer): void {
    if (this.selectedCustomer()?.id === customer.id) {
      this.closeDetail();
      return;
    }

    this.customerService.getCustomer(customer.id).subscribe({
      next: (detail) => {
        this.selectedCustomer.set(detail);
        this.loadCustomerOrders(detail.id, 1);
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedCustomer.set(null);
    this.customerOrders.set([]);
    this.orderPage.set(1);
    this.orderTotalPages.set(0);
  }

  loadCustomerOrders(customerId: string, page = this.orderPage()): void {
    this.isOrdersLoading.set(true);
    this.orderPage.set(page);
    this.customerService.getCustomerOrders(customerId, page, 20).subscribe({
      next: (result) => {
        this.customerOrders.set(result.items);
        this.orderPage.set(result.page);
        this.orderTotalPages.set(result.totalPages);
        this.isOrdersLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isOrdersLoading.set(false);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formErrorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateCustomer();
      return;
    }

    this.customerService.createCustomer(this.buildCreateRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('createCustomerSuccess')),
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  deleteCustomer(customer: Customer): void {
    if (!this.canManage) {
      return;
    }

    const confirmed = confirm(`${this.languageService.translate('delete')} "${customer.fullName}"?`);
    if (!confirmed) {
      return;
    }

    this.customerService.deleteCustomer(customer.id).subscribe({
      next: () => {
        this.successMessage.set(this.languageService.translate('deleteCustomerSuccess'));
        this.loadCustomers();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  previousPage(): void {
    if (this.page() > 1) {
      this.loadCustomers(this.page() - 1);
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.loadCustomers(this.page() + 1);
    }
  }

  previousOrderPage(customerId: string): void {
    if (this.orderPage() > 1) {
      this.loadCustomerOrders(customerId, this.orderPage() - 1);
    }
  }

  nextOrderPage(customerId: string): void {
    if (this.orderPage() < this.orderTotalPages()) {
      this.loadCustomerOrders(customerId, this.orderPage() + 1);
    }
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatDate(value: string | null): string {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(new Date(value));
  }

  private updateCustomer(): void {
    const id = this.editingCustomerId();
    if (!id) {
      this.formErrorMessage.set(this.languageService.translate('genericError'));
      this.isSaving.set(false);
      return;
    }

    this.customerService.updateCustomer(id, this.buildUpdateRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('updateCustomerSuccess')),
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
    this.loadCustomers();
  }

  private buildCreateRequest(): CustomerCreateRequest {
    const raw = this.form.getRawValue();
    return {
      fullName: raw.fullName.trim(),
      phoneNumber: raw.phoneNumber.trim(),
      address: this.optional(raw.address),
      note: this.optional(raw.note)
    };
  }

  private buildUpdateRequest(): CustomerUpdateRequest {
    const raw = this.form.getRawValue();
    return {
      fullName: raw.fullName.trim(),
      phoneNumber: raw.phoneNumber.trim(),
      address: this.optional(raw.address),
      note: this.optional(raw.note),
      isActive: raw.isActive
    };
  }

  private toActiveBoolean(): boolean | undefined {
    if (this.activeFilter() === 'active') {
      return true;
    }

    if (this.activeFilter() === 'inactive') {
      return false;
    }

    return undefined;
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return this.languageService.translate('noPermission');
      }

      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }

      if (error.error?.message) {
        return error.error.message;
      }

      if (error.status === 0) {
        return this.languageService.translate('apiUnavailable');
      }
    }

    return this.languageService.translate('genericError');
  }
}
