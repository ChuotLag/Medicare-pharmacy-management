import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Category } from '../../../core/models/category.model';
import { CategoryService } from '../../../core/services/category.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-category-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="Store" [title]="'categories' | translate" [description]="'categoriesList' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingData' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (category(); as item) {
        <app-ui-card [title]="item.name" [subtitle]="'detail' | translate" icon="category">
          <div class="detail-card-grid">
            <div class="detail-media">
              @if (item.imageUrl) {
                <img [src]="item.imageUrl" [alt]="item.name" />
              } @else {
                <span class="material-symbols-outlined">category</span>
              }
            </div>
            <div class="detail-card-grid">
              <div class="detail-field"><span>{{ 'name' | translate }}</span><strong>{{ item.name }}</strong></div>
              <div class="detail-field"><span>{{ 'description' | translate }}</span><strong>{{ item.description || '-' }}</strong></div>
              <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="item.isActive ? ('active' | translate) : ('inactive' | translate)" [tone]="item.isActive ? 'success' : 'neutral'" /></div>
              <div class="detail-field"><span>{{ 'createdDate' | translate }}</span><strong>{{ formatDate(item.createdAt) }}</strong></div>
            </div>
          </div>
        </app-ui-card>
      }
    </div>
  `
})
export class StoreCategoryDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryService = inject(CategoryService);
  private readonly languageService = inject(LanguageService);

  readonly category = signal<Category | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.categoryService.getCategory(id).subscribe({
      next: (category) => {
        this.category.set(category);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/store/categories']);
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('vi-VN').format(new Date(value));
  }

  private readError(error: unknown): string {
    return error instanceof HttpErrorResponse && error.status === 404
      ? this.languageService.translate('notFound')
      : this.languageService.translate('genericError');
  }
}
