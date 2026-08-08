import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AdminStore, AdminStoreCreateRequest } from '../../../core/models/admin-store.model';
import { AdminStoreService } from '../../../core/services/admin-store.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-admin-stores-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './admin-stores-page.component.html',
  styleUrl: './admin-stores-page.component.css'
})
export class AdminStoresPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly storeService = inject(AdminStoreService);
  private readonly languageService = inject(LanguageService);

  readonly stores = signal<AdminStore[]>([]);
  readonly selectedStore = signal<AdminStore | null>(null);
  readonly keyword = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isCreateOpen = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    storeName: ['', Validators.required],
    storeCode: ['', Validators.required],
    address: [''],
    phoneNumber: [''],
    ownerFullName: ['', Validators.required],
    ownerEmail: ['', [Validators.required, Validators.email]],
    ownerPassword: ['', Validators.required]
  });

  readonly filteredStores = computed(() => {
    const term = this.keyword().trim().toLowerCase();
    const stores = this.stores();

    if (!term) {
      return stores;
    }

    return stores.filter((store) =>
      [store.storeCode, store.storeName, store.address, store.phoneNumber, store.owner?.fullName, store.owner?.email]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(term))
    );
  });
  readonly activeStoreCount = computed(() => this.stores().filter((store) => store.isActive).length);
  readonly databaseStoreCount = computed(() => this.stores().filter((store) => store.databaseName).length);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredStores().length / this.pageSize())));
  readonly pagedStores = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.filteredStores().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadStores();
  }

  loadStores(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.storeService.getStores().subscribe({
      next: (stores) => {
        this.stores.set(stores);
        this.page.set(1);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  openCreate(): void {
    this.form.reset();
    this.successMessage.set('');
    this.errorMessage.set('');
    this.isCreateOpen.set(true);
  }

  search(): void {
    this.page.set(1);
  }

  closeCreate(): void {
    this.isCreateOpen.set(false);
    this.form.reset();
  }

  selectStore(store: AdminStore): void {
    this.selectedStore.set(store);
    this.storeService.getStore(store.storeId).subscribe({
      next: (detail) => this.selectedStore.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const raw = this.form.getRawValue();
    const request: AdminStoreCreateRequest = {
      storeName: raw.storeName.trim(),
      storeCode: raw.storeCode.trim(),
      address: this.optional(raw.address),
      phoneNumber: this.optional(raw.phoneNumber),
      ownerFullName: raw.ownerFullName.trim(),
      ownerEmail: raw.ownerEmail.trim(),
      ownerPassword: raw.ownerPassword
    };

    this.storeService.createStore(request).subscribe({
      next: () => {
        this.successMessage.set(this.languageService.translate('adminStores.createSuccess'));
        this.isSaving.set(false);
        this.closeCreate();
        this.loadStores();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  statusLabel(store: AdminStore): string {
    return store.isActive
      ? this.languageService.translate('active')
      : this.languageService.translate('inactive');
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
