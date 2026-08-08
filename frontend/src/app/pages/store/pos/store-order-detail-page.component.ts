import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { OrderDetail, OrderUpdateRequest } from '../../../core/models/order.model';
import { Product } from '../../../core/models/product.model';
import { LanguageService } from '../../../core/services/language.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';
import { StoreOrderEditModalComponent } from './store-order-edit-modal.component';

@Component({
  selector: 'app-store-order-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent, StoreOrderEditModalComponent],
  template: `
    <div class="detail-layout">
      <app-page-header [title]="'orders' | translate" [description]="'detail' | translate" actionLabel="" />
      <div class="detail-toolbar">
        <app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button>
        @if (order(); as item) {
          @if (canEditOrder(item)) {
            <app-ui-button variant="secondary" icon="edit" (click)="openEditOrder(item)">{{ 'editOrder' | translate }}</app-ui-button>
          }
        }
      </div>
      @if (successMessage()) {
        <div class="alert success">{{ successMessage() }}</div>
      }
      @if (isLoading()) {
        <div class="state">{{ 'loadingOrders' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (order(); as item) {
        <app-ui-card [title]="item.orderCode" [subtitle]="'generalInformation' | translate" icon="point_of_sale">
          <div class="detail-card-grid">
            <div class="detail-field"><span>{{ 'customers' | translate }}</span><strong>{{ item.customerName || ('walkInCustomer' | translate) }}</strong></div>
            <div class="detail-field"><span>{{ 'phoneNumber' | translate }}</span><strong>{{ item.customerPhone || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'orderStatus' | translate }}</span><app-status-badge [label]="statusLabel(item.status)" [tone]="statusTone(item.status)" /></div>
            <div class="detail-field"><span>{{ 'prescriptionReviewStatus' | translate }}</span><app-status-badge [label]="statusLabel(item.prescriptionReviewStatus)" [tone]="statusTone(item.prescriptionReviewStatus)" /></div>
            <div class="detail-field"><span>{{ 'totalAmount' | translate }}</span><strong>{{ formatMoney(item.totalAmount) }}</strong></div>
            <div class="detail-field"><span>{{ 'paidAmount' | translate }}</span><strong>{{ formatMoney(item.paidAmount) }}</strong></div>
            <div class="detail-field"><span>{{ 'createdDate' | translate }}</span><strong>{{ formatDate(item.createdAt) }}</strong></div>
            <div class="detail-field"><span>{{ 'completedDate' | translate }}</span><strong>{{ formatDate(item.completedAt) }}</strong></div>
            <div class="detail-field"><span>{{ 'patientClinicalNote' | translate }}</span><strong>{{ item.patientClinicalNote || ('noMedicalNote' | translate) }}</strong></div>
          </div>
        </app-ui-card>

        <app-ui-card [title]="'orderItems' | translate" icon="list_alt">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{{ 'productName' | translate }}</th>
                  <th>{{ 'quantity' | translate }}</th>
                  <th>{{ 'price' | translate }}</th>
                  <th>{{ 'totalAmount' | translate }}</th>
                  <th>{{ 'prescriptionRequired' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (line of item.items; track line.id) {
                  <tr>
                    <td>{{ line.productName }}</td>
                    <td>{{ line.quantity }}</td>
                    <td>{{ formatMoney(line.unitPrice) }}</td>
                    <td>{{ formatMoney(line.totalPrice) }}</td>
                    <td><app-status-badge [label]="line.isPrescriptionRequired ? ('prescriptionRequired' | translate) : ('noPrescriptionRequired' | translate)" [tone]="line.isPrescriptionRequired ? 'warning' : 'info'" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </app-ui-card>

        @if (item.prescription) {
          <app-ui-card [title]="'prescriptionDetail' | translate" icon="clinical_notes">
            <div class="detail-card-grid">
              <div class="detail-field"><span>{{ 'prescriptionReviewStatus' | translate }}</span><strong>{{ statusLabel(item.prescription.reviewStatus) }}</strong></div>
              <div class="detail-field"><span>{{ 'doctorNote' | translate }}</span><strong>{{ item.prescription.doctorNote || '-' }}</strong></div>
              <div class="detail-field"><span>{{ 'reviewedDate' | translate }}</span><strong>{{ formatDate(item.prescription.reviewedAt) }}</strong></div>
              <div class="detail-field"><span>{{ 'createdDate' | translate }}</span><strong>{{ formatDate(item.prescription.createdAt) }}</strong></div>
            </div>
          </app-ui-card>
        }
      }

      <app-store-order-edit-modal
        [order]="editingOrder()"
        [products]="products()"
        [isSaving]="isSavingEdit()"
        [errorMessage]="editErrorMessage()"
        (closed)="closeEditOrder()"
        (saved)="saveOrderUpdate($event)"
      />
    </div>
  `
})
export class StoreOrderDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly productService = inject(ProductService);
  private readonly languageService = inject(LanguageService);

  readonly order = signal<OrderDetail | null>(null);
  readonly editingOrder = signal<OrderDetail | null>(null);
  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(false);
  readonly isSavingEdit = signal(false);
  readonly errorMessage = signal('');
  readonly editErrorMessage = signal('');
  readonly successMessage = signal('');

  ngOnInit(): void {
    this.loadProducts();
    this.loadOrder();
  }

  back(): void {
    this.router.navigate(['/store/pos']);
  }

  openEditOrder(order: OrderDetail): void {
    this.editErrorMessage.set('');
    this.editingOrder.set(order);
  }

  closeEditOrder(): void {
    if (!this.isSavingEdit()) {
      this.editingOrder.set(null);
      this.editErrorMessage.set('');
    }
  }

  saveOrderUpdate(request: OrderUpdateRequest): void {
    const order = this.editingOrder();
    if (!order) {
      return;
    }

    this.isSavingEdit.set(true);
    this.editErrorMessage.set('');
    this.orderService.updateOrder(order.id, request).subscribe({
      next: (detail) => {
        this.order.set(detail);
        this.editingOrder.set(null);
        this.successMessage.set(this.languageService.translate('updateOrderSuccess'));
        this.isSavingEdit.set(false);
      },
      error: (error: unknown) => {
        this.editErrorMessage.set(this.readError(error));
        this.isSavingEdit.set(false);
      }
    });
  }

  canEditOrder(order: OrderDetail): boolean {
    if (order.status === 'Completed' || order.status === 'Cancelled') {
      return false;
    }

    if (order.paidAmount > 0) {
      return false;
    }

    if (order.prescriptionReviewStatus === 'Approved' || order.prescriptionReviewStatus === 'Rejected') {
      return false;
    }

    return order.status === 'Draft'
      || (order.status === 'Pending' && (order.prescriptionReviewStatus === 'NotRequired' || order.prescriptionReviewStatus === 'PendingDoctorApproval'));
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    if (status === 'Completed' || status === 'Approved' || status === 'NotRequired') return 'success';
    if (status === 'Cancelled' || status === 'Rejected') return 'danger';
    if (status === 'Pending' || status === 'PendingDoctorApproval') return 'warning';
    return 'info';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-';
  }

  private loadOrder(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.orderService.getOrder(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  private loadProducts(): void {
    this.productService.getProducts({ isActive: true, page: 1, pageSize: 100 }).subscribe({
      next: (result) => this.products.set(result.items),
      error: () => this.products.set([])
    });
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
