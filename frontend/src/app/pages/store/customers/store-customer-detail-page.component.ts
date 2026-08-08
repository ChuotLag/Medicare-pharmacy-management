import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { CustomerDetail, CustomerOrderHistory } from '../../../core/models/customer.model';
import { CustomerService } from '../../../core/services/customer.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-customer-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="Store" [title]="'customers' | translate" [description]="'orderHistory' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingCustomers' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (customer(); as item) {
        <app-ui-card [title]="item.fullName" [subtitle]="'detail' | translate" icon="person">
          <div class="detail-card-grid">
            <div class="detail-field"><span>{{ 'fullName' | translate }}</span><strong>{{ item.fullName }}</strong></div>
            <div class="detail-field"><span>{{ 'phoneNumber' | translate }}</span><strong>{{ item.phoneNumber }}</strong></div>
            <div class="detail-field"><span>{{ 'address' | translate }}</span><strong>{{ item.address || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'note' | translate }}</span><strong>{{ item.note || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'totalOrders' | translate }}</span><strong>{{ item.totalOrders }}</strong></div>
            <div class="detail-field"><span>{{ 'totalSpent' | translate }}</span><strong>{{ formatMoney(item.totalSpent) }}</strong></div>
            <div class="detail-field"><span>{{ 'latestOrder' | translate }}</span><strong>{{ formatDate(item.lastOrderAt) }}</strong></div>
            <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="item.isActive ? ('active' | translate) : ('inactive' | translate)" [tone]="item.isActive ? 'success' : 'neutral'" /></div>
          </div>
        </app-ui-card>

        <app-ui-card [title]="'orderHistory' | translate" icon="receipt_long">
          @if (orders().length === 0) {
            <div class="state">{{ 'notFound' | translate }}</div>
          } @else {
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{{ 'orderCode' | translate }}</th>
                    <th>{{ 'orderStatus' | translate }}</th>
                    <th>{{ 'prescriptionReviewStatus' | translate }}</th>
                    <th>{{ 'totalAmount' | translate }}</th>
                    <th>{{ 'paidAmount' | translate }}</th>
                    <th>{{ 'createdDate' | translate }}</th>
                    <th>{{ 'completedDate' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (order of orders(); track order.orderId) {
                    <tr>
                      <td>{{ order.orderCode }}</td>
                      <td>{{ statusLabel(order.status) }}</td>
                      <td>{{ statusLabel(order.prescriptionReviewStatus) }}</td>
                      <td>{{ formatMoney(order.totalAmount) }}</td>
                      <td>{{ formatMoney(order.paidAmount) }}</td>
                      <td>{{ formatDate(order.createdAt) }}</td>
                      <td>{{ formatDate(order.completedAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <app-pagination [page]="page()" [pageSize]="pageSize" [totalItems]="totalCount()" [totalPages]="totalPages()" [disabled]="isOrdersLoading()" (pageChange)="loadOrders($event)" />
          }
        </app-ui-card>
      }
    </div>
  `
})
export class StoreCustomerDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly customerService = inject(CustomerService);
  private readonly languageService = inject(LanguageService);

  readonly customer = signal<CustomerDetail | null>(null);
  readonly orders = signal<CustomerOrderHistory[]>([]);
  readonly page = signal(1);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isOrdersLoading = signal(false);
  readonly errorMessage = signal('');
  readonly pageSize = 25;
  private customerId = '';

  ngOnInit(): void {
    this.customerId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.customerId) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.customerService.getCustomer(this.customerId).subscribe({
      next: (customer) => {
        this.customer.set(customer);
        this.isLoading.set(false);
        this.loadOrders(1);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.languageService.translate('genericError'));
        this.isLoading.set(false);
      }
    });
  }

  loadOrders(page: number): void {
    this.isOrdersLoading.set(true);
    this.customerService.getCustomerOrders(this.customerId, page, this.pageSize).subscribe({
      next: (result) => {
        this.orders.set(result.items);
        this.page.set(result.page);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(result.totalPages);
        this.isOrdersLoading.set(false);
      },
      error: () => this.isOrdersLoading.set(false)
    });
  }

  back(): void {
    this.router.navigate(['/store/customers']);
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-';
  }
}
