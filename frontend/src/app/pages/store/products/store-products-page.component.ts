import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TokenService } from '../../../core/auth/token.service';
import { Category } from '../../../core/models/category.model';
import { Product, ProductCreateRequest, ProductUpdateRequest } from '../../../core/models/product.model';
import { CategoryService } from '../../../core/services/category.service';
import { LanguageService } from '../../../core/services/language.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type ProductFormMode = 'create' | 'edit';
type BooleanFilter = 'all' | 'true' | 'false';

@Component({
  selector: 'app-store-products-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-products-page.component.html',
  styleUrl: './store-products-page.component.css'
})
export class StoreProductsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly selectedProduct = signal<Product | null>(null);
  readonly keyword = signal('');
  readonly categoryId = signal('');
  readonly activeFilter = signal<BooleanFilter>('all');
  readonly prescriptionFilter = signal<BooleanFilter>('all');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<ProductFormMode>('create');
  readonly editingProductId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    price: [0, [Validators.required, Validators.min(0.01)]],
    imageUrl: [''],
    barcode: [''],
    categoryId: ['', Validators.required],
    isActive: [true],
    isPrescriptionRequired: [false]
  });

  get canManage(): boolean {
    return this.tokenService.currentUser()?.role === 'StoreOwner';
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  loadCategories(): void {
    this.categoryService.getCategories({ isActive: true, page: 1, pageSize: 200 }).subscribe({
      next: (result) => this.categories.set(result.items),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  loadProducts(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.productService
      .getProducts({
        keyword: this.keyword().trim() || undefined,
        categoryId: this.categoryId() || undefined,
        isActive: this.toBoolean(this.activeFilter()),
        isPrescriptionRequired: this.toBoolean(this.prescriptionFilter()),
        page: this.page(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (result) => {
          this.products.set(result.items);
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
    this.loadProducts(1);
  }

  openCreate(): void {
    if (!this.canManage) return;

    this.formMode.set('create');
    this.editingProductId.set(null);
    this.form.reset({
      name: '',
      description: '',
      price: 0,
      imageUrl: '',
      barcode: '',
      categoryId: this.categories()[0]?.id ?? '',
      isActive: true,
      isPrescriptionRequired: false
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(product: Product): void {
    if (!this.canManage) return;

    this.formMode.set('edit');
    this.editingProductId.set(product.id);
    this.form.reset({
      name: product.name,
      description: product.description ?? '',
      price: product.price,
      imageUrl: product.imageUrl ?? '',
      barcode: product.barcode ?? '',
      categoryId: product.categoryId,
      isActive: product.isActive,
      isPrescriptionRequired: product.isPrescriptionRequired
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingProductId.set(null);
    this.formErrorMessage.set('');
    this.form.reset({
      name: '',
      description: '',
      price: 0,
      imageUrl: '',
      barcode: '',
      categoryId: '',
      isActive: true,
      isPrescriptionRequired: false
    });
  }

  selectProduct(product: Product): void {
    if (this.selectedProduct()?.id === product.id) {
      this.selectedProduct.set(null);
      return;
    }

    this.selectedProduct.set(product);
    this.productService.getProduct(product.id).subscribe({
      next: (detail) => this.selectedProduct.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedProduct.set(null);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formErrorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateProduct();
      return;
    }

    this.productService.createProduct(this.buildRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('createProductSuccess')),
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  deleteProduct(product: Product): void {
    if (!this.canManage) return;

    if (!confirm(`${this.languageService.translate('deleteProductConfirm')} "${product.name}"?`)) {
      return;
    }

    this.productService.deleteProduct(product.id).subscribe({
      next: () => {
        this.successMessage.set(this.languageService.translate('deleteProductSuccess'));
        this.loadProducts();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(new Date(value));
  }

  private updateProduct(): void {
    const id = this.editingProductId();
    if (!id) {
      this.formErrorMessage.set(this.languageService.translate('productUpdateTargetMissing'));
      this.isSaving.set(false);
      return;
    }

    this.productService.updateProduct(id, this.buildRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('updateProductSuccess')),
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
    this.loadProducts();
  }

  private buildRequest(): ProductCreateRequest | ProductUpdateRequest {
    const raw = this.form.getRawValue();
    return {
      name: raw.name.trim(),
      description: this.optional(raw.description),
      price: Number(raw.price),
      imageUrl: this.optional(raw.imageUrl),
      barcode: this.optional(raw.barcode),
      categoryId: raw.categoryId,
      isActive: raw.isActive,
      isPrescriptionRequired: raw.isPrescriptionRequired
    };
  }

  private toBoolean(value: BooleanFilter): boolean | undefined {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return this.languageService.translate('noPermission');
      if (typeof error.error === 'string' && error.error.trim()) return error.error;
      if (error.error?.message) {
        const message = String(error.error.message);
        if (message.toLowerCase().includes('barcode already exists')) {
          return this.languageService.translate('barcodeAlreadyExists');
        }

        return message;
      }

      if (error.status === 0) return this.languageService.translate('apiUnavailable');
    }

    return this.languageService.translate('genericError');
  }
}
