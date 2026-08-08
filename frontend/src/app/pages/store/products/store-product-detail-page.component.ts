import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Product } from '../../../core/models/product.model';
import { LanguageService } from '../../../core/services/language.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-product-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="Store" [title]="'products' | translate" [description]="'productsList' | translate" actionLabel="" />
      <div class="detail-toolbar">
        <app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button>
      </div>

      @if (isLoading()) {
        <div class="state">{{ 'loadingData' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (product(); as item) {
        <app-ui-card [title]="item.name" [subtitle]="'detail' | translate" icon="inventory_2">
          <div class="detail-card-grid">
            <div class="detail-media">
              @if (item.imageUrl) {
                <img [src]="item.imageUrl" [alt]="item.name" />
              } @else {
                <span class="material-symbols-outlined">medication</span>
              }
            </div>
            <div class="detail-card-grid">
              <div class="detail-field"><span>{{ 'productName' | translate }}</span><strong>{{ item.name }}</strong></div>
              <div class="detail-field"><span>{{ 'barcode' | translate }}</span><strong>{{ item.barcode || '-' }}</strong></div>
              <div class="detail-field"><span>{{ 'category' | translate }}</span><strong>{{ item.categoryName }}</strong></div>
              <div class="detail-field"><span>{{ 'price' | translate }}</span><strong>{{ formatMoney(item.price) }}</strong></div>
              <div class="detail-field"><span>{{ 'prescriptionRequired' | translate }}</span><app-status-badge [label]="item.isPrescriptionRequired ? ('prescriptionRequired' | translate) : ('noPrescriptionRequired' | translate)" [tone]="item.isPrescriptionRequired ? 'warning' : 'info'" /></div>
              <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="item.isActive ? ('active' | translate) : ('inactive' | translate)" [tone]="item.isActive ? 'success' : 'neutral'" /></div>
              <div class="detail-field"><span>{{ 'createdDate' | translate }}</span><strong>{{ formatDate(item.createdAt) }}</strong></div>
            </div>
          </div>
          <div class="detail-field state compact"><span>{{ 'description' | translate }}</span><strong>{{ item.description || '-' }}</strong></div>
        </app-ui-card>
      }
    </div>
  `
})
export class StoreProductDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  private readonly languageService = inject(LanguageService);

  readonly product = signal<Product | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.productService.getProduct(id).subscribe({
      next: (product) => {
        this.product.set(product);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/store/products']);
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('vi-VN').format(new Date(value));
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return this.languageService.translate('notFound');
    }

    return error instanceof HttpErrorResponse && error.error?.message ? error.error.message : this.languageService.translate('genericError');
  }
}
