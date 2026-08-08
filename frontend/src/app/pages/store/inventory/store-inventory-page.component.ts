import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TokenService } from '../../../core/auth/token.service';
import {
  InventoryAlert,
  InventoryBatch,
  InventoryBatchCreateRequest,
  InventoryBatchUpdateRequest
} from '../../../core/models/inventory.model';
import { Product } from '../../../core/models/product.model';
import { InventoryService } from '../../../core/services/inventory.service';
import { LanguageService } from '../../../core/services/language.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type InventoryFormMode = 'create' | 'edit';
type ActiveFilter = 'all' | 'active' | 'inactive';
type StockStatusFilter = 'available' | 'all' | 'inStock' | 'lowStock' | 'outOfStock';

@Component({
  selector: 'app-store-inventory-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-inventory-page.component.html',
  styleUrl: './store-inventory-page.component.css'
})
export class StoreInventoryPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly inventoryService = inject(InventoryService);
  private readonly productService = inject(ProductService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly batches = signal<InventoryBatch[]>([]);
  readonly products = signal<Product[]>([]);
  readonly alerts = signal<InventoryAlert[]>([]);
  readonly alertTitle = signal('');
  readonly selectedBatch = signal<InventoryBatch | null>(null);
  readonly keyword = signal('');
  readonly productId = signal('');
  readonly activeFilter = signal<ActiveFilter>('active');
  readonly stockStatusFilter = signal<StockStatusFilter>('available');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isAlertLoading = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<InventoryFormMode>('create');
  readonly editingBatchId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.nonNullable.group(
    {
      productId: ['', Validators.required],
      batchNumber: ['', Validators.required],
      quantity: [0, [Validators.required, Validators.min(0)]],
      importPrice: [0, [Validators.required, Validators.min(0)]],
      sellingPrice: [0, [Validators.required, Validators.min(0.01)]],
      manufactureDate: ['', Validators.required],
      expiryDate: ['', Validators.required],
      lowStockThreshold: [0, [Validators.required, Validators.min(0)]],
      isActive: [true]
    },
    { validators: [this.expiryAfterManufactureValidator] }
  );

  get canManage(): boolean {
    return this.tokenService.currentUser()?.role === 'StoreOwner';
  }

  ngOnInit(): void {
    this.loadProducts();
    this.loadInventory();
  }

  loadProducts(): void {
    this.productService.getProducts({ isActive: true, page: 1, pageSize: 500 }).subscribe({
      next: (result) => this.products.set(result.items),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  loadInventory(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.inventoryService
      .getInventory({
        keyword: this.keyword().trim() || undefined,
        productId: this.productId() || undefined,
        isActive: this.toActiveBoolean(),
        stockStatus: this.stockStatusFilter(),
        page: this.page(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (result) => {
          this.batches.set(result.items);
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
    this.loadInventory(1);
  }

  showLowStock(): void {
    this.isAlertLoading.set(true);
    this.alertTitle.set(this.languageService.translate('inventory.lowStock'));
    this.inventoryService.getLowStock().subscribe({
      next: (alerts) => {
        this.alerts.set(alerts);
        this.isAlertLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isAlertLoading.set(false);
      }
    });
  }

  showNearExpiry(): void {
    this.isAlertLoading.set(true);
    this.alertTitle.set(this.languageService.translate('inventory.nearExpiry60'));
    this.inventoryService.getNearExpiry(60).subscribe({
      next: (alerts) => {
        this.alerts.set(alerts);
        this.isAlertLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isAlertLoading.set(false);
      }
    });
  }

  clearAlerts(): void {
    this.alerts.set([]);
    this.alertTitle.set('');
  }

  openCreate(): void {
    if (!this.canManage) {
      return;
    }

    this.formMode.set('create');
    this.editingBatchId.set(null);
    this.form.controls.productId.enable();
    this.form.reset({
      productId: this.products()[0]?.id ?? '',
      batchNumber: '',
      quantity: 0,
      importPrice: 0,
      sellingPrice: 0,
      manufactureDate: '',
      expiryDate: '',
      lowStockThreshold: 0,
      isActive: true
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(batch: InventoryBatch): void {
    if (!this.canManage) {
      return;
    }

    this.formMode.set('edit');
    this.editingBatchId.set(batch.id);
    this.form.controls.productId.disable();
    this.form.reset({
      productId: batch.productId,
      batchNumber: batch.batchNumber,
      quantity: batch.quantity,
      importPrice: batch.importPrice,
      sellingPrice: batch.sellingPrice,
      manufactureDate: this.toDateInput(batch.manufactureDate),
      expiryDate: this.toDateInput(batch.expiryDate),
      lowStockThreshold: batch.lowStockThreshold,
      isActive: batch.isActive
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingBatchId.set(null);
    this.form.controls.productId.enable();
    this.formErrorMessage.set('');
    this.form.reset({
      productId: '',
      batchNumber: '',
      quantity: 0,
      importPrice: 0,
      sellingPrice: 0,
      manufactureDate: '',
      expiryDate: '',
      lowStockThreshold: 0,
      isActive: true
    });
  }

  selectBatch(batch: InventoryBatch): void {
    if (this.selectedBatch()?.id === batch.id) {
      this.selectedBatch.set(null);
      return;
    }

    this.selectedBatch.set(batch);
    this.inventoryService.getInventoryBatch(batch.id).subscribe({
      next: (detail) => this.selectedBatch.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedBatch.set(null);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formErrorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateBatch();
      return;
    }

    this.inventoryService.createInventoryBatch(this.buildCreateRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('inventory.createSuccess')),
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  deleteBatch(batch: InventoryBatch): void {
    if (!this.canManage) {
      return;
    }

    const confirmed = confirm(`${this.languageService.translate('inventory.deleteConfirm')} "${batch.batchNumber}"?`);
    if (!confirmed) {
      return;
    }

    this.inventoryService.deleteInventoryBatch(batch.id).subscribe({
      next: () => {
        this.successMessage.set(this.languageService.translate('inventory.deleteSuccess'));
        this.loadInventory();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  previousPage(): void {
    if (this.page() > 1) {
      this.loadInventory(this.page() - 1);
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.loadInventory(this.page() + 1);
    }
  }

  stockLabel(batch: Pick<InventoryBatch, 'quantity' | 'lowStockThreshold'>): string {
    if (batch.quantity === 0) {
      return this.languageService.translate('outOfStock');
    }

    return batch.quantity <= batch.lowStockThreshold
      ? this.languageService.translate('lowStock')
      : this.languageService.translate('inStock');
  }

  stockTone(batch: Pick<InventoryBatch, 'quantity' | 'lowStockThreshold'>): 'success' | 'warning' | 'danger' {
    if (batch.quantity === 0) {
      return 'danger';
    }

    return batch.quantity <= batch.lowStockThreshold ? 'warning' : 'success';
  }

  expiryLabel(value: string): string {
    const now = new Date();
    const expiry = new Date(value);
    const near = new Date(now);
    near.setDate(now.getDate() + 60);

    if (expiry < now) {
      return this.languageService.translate('expired');
    }

    return expiry <= near ? this.languageService.translate('nearExpiry') : this.languageService.translate('valid');
  }

  expiryTone(value: string): 'success' | 'warning' | 'danger' {
    const label = this.expiryLabel(value);
    if (label === this.languageService.translate('expired')) {
      return 'danger';
    }

    return label === this.languageService.translate('nearExpiry') ? 'warning' : 'success';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(new Date(value));
  }

  private updateBatch(): void {
    const id = this.editingBatchId();
    if (!id) {
      this.formErrorMessage.set(this.languageService.translate('genericError'));
      this.isSaving.set(false);
      return;
    }

    this.inventoryService.updateInventoryBatch(id, this.buildUpdateRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('inventory.updateSuccess')),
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
    this.loadInventory();
  }

  private buildCreateRequest(): InventoryBatchCreateRequest {
    const raw = this.form.getRawValue();
    return {
      productId: raw.productId,
      batchNumber: raw.batchNumber.trim(),
      quantity: Number(raw.quantity),
      importPrice: Number(raw.importPrice),
      sellingPrice: Number(raw.sellingPrice),
      manufactureDate: this.toUtcIso(raw.manufactureDate),
      expiryDate: this.toUtcIso(raw.expiryDate),
      lowStockThreshold: Number(raw.lowStockThreshold)
    };
  }

  private buildUpdateRequest(): InventoryBatchUpdateRequest {
    const raw = this.form.getRawValue();
    return {
      batchNumber: raw.batchNumber.trim(),
      quantity: Number(raw.quantity),
      importPrice: Number(raw.importPrice),
      sellingPrice: Number(raw.sellingPrice),
      manufactureDate: this.toUtcIso(raw.manufactureDate),
      expiryDate: this.toUtcIso(raw.expiryDate),
      lowStockThreshold: Number(raw.lowStockThreshold),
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

  private toDateInput(value: string): string {
    return value ? value.slice(0, 10) : '';
  }

  private toUtcIso(value: string): string {
    return new Date(`${value}T00:00:00Z`).toISOString();
  }

  private expiryAfterManufactureValidator(control: AbstractControl): ValidationErrors | null {
    const manufactureDate = control.get('manufactureDate')?.value;
    const expiryDate = control.get('expiryDate')?.value;

    if (!manufactureDate || !expiryDate) {
      return null;
    }

    return new Date(expiryDate) > new Date(manufactureDate) ? null : { expiryBeforeManufacture: true };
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
