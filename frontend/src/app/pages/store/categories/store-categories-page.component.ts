import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TokenService } from '../../../core/auth/token.service';
import { Category, CategoryCreateRequest, CategoryUpdateRequest } from '../../../core/models/category.model';
import { CategoryService } from '../../../core/services/category.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type CategoryFormMode = 'create' | 'edit';
type ActiveFilter = 'all' | 'active' | 'inactive';

@Component({
  selector: 'app-store-categories-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-categories-page.component.html',
  styleUrl: './store-categories-page.component.css'
})
export class StoreCategoriesPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly categories = signal<Category[]>([]);
  readonly selectedCategory = signal<Category | null>(null);
  readonly keyword = signal('');
  readonly activeFilter = signal<ActiveFilter>('all');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<CategoryFormMode>('create');
  readonly editingCategoryId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    imageUrl: [''],
    isActive: [true]
  });

  get canManage(): boolean {
    return this.tokenService.currentUser()?.role === 'StoreOwner';
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.categoryService
      .getCategories({
        keyword: this.keyword().trim() || undefined,
        isActive: this.toActiveBoolean(),
        page: this.page(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (result) => {
          this.categories.set(result.items);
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
    this.loadCategories(1);
  }

  openCreate(): void {
    if (!this.canManage) return;

    this.formMode.set('create');
    this.editingCategoryId.set(null);
    this.form.reset({ name: '', description: '', imageUrl: '', isActive: true });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(category: Category): void {
    if (!this.canManage) return;

    this.formMode.set('edit');
    this.editingCategoryId.set(category.id);
    this.form.reset({
      name: category.name,
      description: category.description ?? '',
      imageUrl: category.imageUrl ?? '',
      isActive: category.isActive
    });
    this.formErrorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingCategoryId.set(null);
    this.formErrorMessage.set('');
    this.form.reset({ name: '', description: '', imageUrl: '', isActive: true });
  }

  selectCategory(category: Category): void {
    if (this.selectedCategory()?.id === category.id) {
      this.selectedCategory.set(null);
      return;
    }

    this.selectedCategory.set(category);
    this.categoryService.getCategory(category.id).subscribe({
      next: (detail) => this.selectedCategory.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedCategory.set(null);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formErrorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateCategory();
      return;
    }

    this.categoryService.createCategory(this.buildRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('createCategorySuccess')),
      error: (error: unknown) => {
        this.formErrorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  deleteCategory(category: Category): void {
    if (!this.canManage) return;

    if (!confirm(`${this.languageService.translate('deleteCategoryConfirm')} "${category.name}"?`)) {
      return;
    }

    this.categoryService.deleteCategory(category.id).subscribe({
      next: () => {
        this.successMessage.set(this.languageService.translate('deleteCategorySuccess'));
        this.loadCategories();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(new Date(value));
  }

  private updateCategory(): void {
    const id = this.editingCategoryId();
    if (!id) {
      this.formErrorMessage.set(this.languageService.translate('categoryUpdateTargetMissing'));
      this.isSaving.set(false);
      return;
    }

    this.categoryService.updateCategory(id, this.buildRequest()).subscribe({
      next: () => this.afterSave(this.languageService.translate('updateCategorySuccess')),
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
    this.loadCategories();
  }

  private buildRequest(): CategoryCreateRequest | CategoryUpdateRequest {
    const raw = this.form.getRawValue();
    return {
      name: raw.name.trim(),
      description: this.optional(raw.description),
      imageUrl: this.optional(raw.imageUrl),
      isActive: raw.isActive
    };
  }

  private toActiveBoolean(): boolean | undefined {
    if (this.activeFilter() === 'active') return true;
    if (this.activeFilter() === 'inactive') return false;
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
      if (error.error?.message) return error.error.message;
      if (error.status === 0) return this.languageService.translate('apiUnavailable');
    }

    return this.languageService.translate('genericError');
  }
}
