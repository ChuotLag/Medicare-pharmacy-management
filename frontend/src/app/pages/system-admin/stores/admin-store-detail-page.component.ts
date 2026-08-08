import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AdminStore } from '../../../core/models/admin-store.model';
import { AdminStoreService } from '../../../core/services/admin-store.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-admin-store-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="SystemAdmin" [title]="'stores' | translate" [description]="'detail' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingData' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (store(); as item) {
        <app-ui-card [title]="item.storeName" [subtitle]="item.storeCode" icon="store">
          <div class="detail-card-grid">
            <div class="detail-field"><span>Store code</span><strong>{{ item.storeCode }}</strong></div>
            <div class="detail-field"><span>Store name</span><strong>{{ item.storeName }}</strong></div>
            <div class="detail-field"><span>{{ 'address' | translate }}</span><strong>{{ item.address || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'phoneNumber' | translate }}</span><strong>{{ item.phoneNumber || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="item.isActive ? ('active' | translate) : ('inactive' | translate)" [tone]="item.isActive ? 'success' : 'neutral'" /></div>
            <div class="detail-field"><span>Database</span><strong>{{ item.databaseName || '-' }}</strong></div>
            <div class="detail-field"><span>Owner</span><strong>{{ item.owner?.fullName || '-' }}</strong></div>
            <div class="detail-field"><span>Email</span><strong>{{ item.owner?.email || '-' }}</strong></div>
          </div>
        </app-ui-card>
      }
    </div>
  `
})
export class AdminStoreDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly storeService = inject(AdminStoreService);
  private readonly languageService = inject(LanguageService);

  readonly store = signal<AdminStore | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.storeService.getStore(id).subscribe({
      next: (store) => {
        this.store.set(store);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.languageService.translate('genericError'));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/admin/stores']);
  }
}
