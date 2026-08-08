import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { InventoryBatch } from '../../../core/models/inventory.model';
import { InventoryService } from '../../../core/services/inventory.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-inventory-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="Store" [title]="'inventory' | translate" [description]="'detail' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingData' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (batch(); as item) {
        <app-ui-card [title]="item.productName" [subtitle]="item.batchNumber" icon="warehouse">
          <div class="detail-card-grid">
            <div class="detail-field"><span>{{ 'productName' | translate }}</span><strong>{{ item.productName }}</strong></div>
            <div class="detail-field"><span>{{ 'batchNumber' | translate }}</span><strong>{{ item.batchNumber }}</strong></div>
            <div class="detail-field"><span>{{ 'quantity' | translate }}</span><strong>{{ item.quantity }}</strong></div>
            <div class="detail-field"><span>{{ 'lowStockThreshold' | translate }}</span><strong>{{ item.lowStockThreshold }}</strong></div>
            <div class="detail-field"><span>{{ 'importPrice' | translate }}</span><strong>{{ formatMoney(item.importPrice) }}</strong></div>
            <div class="detail-field"><span>{{ 'sellingPrice' | translate }}</span><strong>{{ formatMoney(item.sellingPrice) }}</strong></div>
            <div class="detail-field"><span>{{ 'manufactureDate' | translate }}</span><strong>{{ formatDate(item.manufactureDate) }}</strong></div>
            <div class="detail-field"><span>{{ 'expiryDate' | translate }}</span><strong>{{ formatDate(item.expiryDate) }}</strong></div>
            <div class="detail-field"><span>{{ 'stockStatus' | translate }}</span><app-status-badge [label]="stockLabel(item)" [tone]="stockTone(item)" /></div>
            <div class="detail-field"><span>{{ 'expiryStatus' | translate }}</span><app-status-badge [label]="item.isNearExpiry ? ('nearExpiry' | translate) : ('valid' | translate)" [tone]="item.isNearExpiry ? 'warning' : 'success'" /></div>
          </div>
        </app-ui-card>
      }
    </div>
  `
})
export class StoreInventoryDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inventoryService = inject(InventoryService);
  private readonly languageService = inject(LanguageService);

  readonly batch = signal<InventoryBatch | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.inventoryService.getInventoryBatch(id).subscribe({
      next: (batch) => {
        this.batch.set(batch);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.languageService.translate('genericError'));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/store/inventory']);
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-';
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
}
