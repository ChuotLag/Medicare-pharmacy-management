import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InventoryBatch } from '../../../core/models/inventory.model';
import { Order, OrderDetail, OrderUpdateRequest } from '../../../core/models/order.model';
import { Product } from '../../../core/models/product.model';
import { InventoryService } from '../../../core/services/inventory.service';
import { LanguageService } from '../../../core/services/language.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';
import { StoreOrderEditModalComponent } from './store-order-edit-modal.component';

interface PosLine {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-store-pos-page',
  standalone: true,
  imports: [
    FormsModule,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    TranslatePipe,
    UiButtonComponent,
    UiCardComponent,
    StoreOrderEditModalComponent
  ],
  templateUrl: './store-pos-page.component.html',
  styleUrl: './store-pos-page.component.css'
})
export class StorePosPageComponent implements OnInit {
  @ViewChild('barcodeInput') private barcodeInput?: ElementRef<HTMLInputElement>;

  private readonly productService = inject(ProductService);
  private readonly inventoryService = inject(InventoryService);
  private readonly orderService = inject(OrderService);
  private readonly languageService = inject(LanguageService);

  readonly products = signal<Product[]>([]);
  readonly inventoryBatches = signal<InventoryBatch[]>([]);
  readonly inventoryLoaded = signal(false);
  readonly orderLines = signal<PosLine[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly selectedOrder = signal<OrderDetail | null>(null);
  readonly editingOrder = signal<OrderDetail | null>(null);
  readonly completingOrder = signal<Order | OrderDetail | null>(null);
  readonly productKeyword = signal('');
  readonly barcode = signal('');
  readonly orderKeyword = signal('');
  readonly statusFilter = signal('');
  readonly reviewFilter = signal('');
  readonly isLoadingProducts = signal(false);
  readonly isLoadingInventory = signal(false);
  readonly isLoadingOrders = signal(false);
  readonly isSavingEdit = signal(false);
  readonly orderPage = signal(1);
  readonly orderPageSize = signal(25);
  readonly orderTotalCount = signal(0);
  readonly orderTotalPages = signal(0);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly editErrorMessage = signal('');
  readonly customerMode = signal<'walkIn' | 'info'>('walkIn');
  readonly customerName = signal('');
  readonly customerPhone = signal('');
  readonly customerAddress = signal('');
  readonly customerNote = signal('');
  readonly note = signal('');
  readonly patientClinicalNote = signal('');
  readonly paidAmount = signal(0);

  ngOnInit(): void {
    this.loadProducts();
    this.loadInventoryBatches();
    this.loadOrders();
  }

  get draftTotal(): number {
    return this.orderLines().reduce((total, line) => total + line.product.price * line.quantity, 0);
  }

  loadProducts(): void {
    this.isLoadingProducts.set(true);
    this.productService.getProducts({ keyword: this.productKeyword().trim() || undefined, isActive: true, page: 1, pageSize: 100 }).subscribe({
      next: (result) => {
        this.products.set(result.items);
        this.isLoadingProducts.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoadingProducts.set(false);
      }
    });
  }

  loadInventoryBatches(): void {
    this.isLoadingInventory.set(true);
    this.inventoryService.getInventory({ isActive: true, page: 1, pageSize: 500 }).subscribe({
      next: (result) => {
        this.inventoryBatches.set(result.items);
        this.inventoryLoaded.set(true);
        this.isLoadingInventory.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.inventoryLoaded.set(true);
        this.isLoadingInventory.set(false);
      }
    });
  }

  loadOrders(page = this.orderPage()): void {
    this.isLoadingOrders.set(true);
    this.orderPage.set(page);
    this.orderService.getOrders({
      keyword: this.orderKeyword().trim() || undefined,
      status: this.statusFilter() || undefined,
      prescriptionReviewStatus: this.reviewFilter() || undefined,
      page: this.orderPage(),
      pageSize: this.orderPageSize()
    }).subscribe({
      next: (result) => {
        this.orders.set(result.items);
        this.orderPage.set(result.page);
        this.orderTotalCount.set(result.totalCount);
        this.orderTotalPages.set(result.totalPages);
        this.isLoadingOrders.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoadingOrders.set(false);
      }
    });
  }

  addProduct(product: Product): boolean {
    if (this.isOutOfStock(product.id)) {
      this.errorMessage.set(this.languageService.translate('productOutOfStock'));
      return false;
    }

    const available = this.availableStock(product.id);
    const existing = this.orderLines().find((line) => line.product.id === product.id);
    if (existing) {
      if (available !== null && existing.quantity >= available) {
        this.errorMessage.set(this.languageService.translate('productInsufficientStock'));
        return false;
      }

      existing.quantity += 1;
      this.orderLines.set([...this.orderLines()]);
      return true;
    }

    this.orderLines.set([...this.orderLines(), { product, quantity: 1 }]);
    return true;
  }

  addByBarcode(): void {
    const barcode = this.barcode().trim();
    this.errorMessage.set('');
    this.successMessage.set('');
    if (!barcode) {
      this.errorMessage.set(this.languageService.translate('barcodeRequired'));
      this.focusBarcode();
      return;
    }

    this.productService.getProductByBarcode(barcode).subscribe({
      next: (product) => {
        if (this.addProduct(product)) {
          this.successMessage.set(this.languageService.translate('productAddedToOrder'));
          this.barcode.set('');
        }

        this.focusBarcode();
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.errorMessage.set(this.languageService.translate('barcodeProductNotFound'));
        } else {
          const message = this.readError(error);
          this.errorMessage.set(message || this.languageService.translate('cannotAddProduct'));
        }

        this.focusBarcode();
      }
    });
  }

  changeQuantity(productId: string, delta: number): void {
    if (delta > 0) {
      const line = this.orderLines().find((item) => item.product.id === productId);
      const available = this.availableStock(productId);
      if (line && available !== null && line.quantity >= available) {
        this.errorMessage.set(this.languageService.translate('productInsufficientStock'));
        return;
      }
    }

    const lines = this.orderLines()
      .map((line) => line.product.id === productId ? { ...line, quantity: line.quantity + delta } : line)
      .filter((line) => line.quantity > 0);
    this.orderLines.set(lines);
  }

  removeLine(productId: string): void {
    this.orderLines.set(this.orderLines().filter((line) => line.product.id !== productId));
  }

  createOrder(): void {
    this.errorMessage.set('');
    if (this.orderLines().length === 0) {
      this.errorMessage.set(this.languageService.translate('orderItemsRequired'));
      return;
    }

    if (this.customerMode() === 'info' && !this.customerName().trim() && !this.customerPhone().trim()) {
      this.errorMessage.set(this.languageService.translate('customerNameOrPhoneRequired'));
      return;
    }

    this.orderService.createOrder({
      customerId: null,
      customerName: this.customerMode() === 'info' ? this.optional(this.customerName()) : null,
      customerPhone: this.customerMode() === 'info' ? this.optional(this.customerPhone()) : null,
      customerAddress: this.customerMode() === 'info' ? this.optional(this.customerAddress()) : null,
      customerNote: this.customerMode() === 'info' ? this.optional(this.customerNote()) : null,
      note: this.optional(this.note()),
      patientClinicalNote: this.optional(this.patientClinicalNote()),
      items: this.orderLines().map((line) => ({ productId: line.product.id, quantity: line.quantity }))
    }).subscribe({
      next: (order) => {
        this.successMessage.set(`${this.languageService.translate('createOrderSuccess')} ${order.orderCode}.`);
        this.selectedOrder.set(order);
        this.paidAmount.set(order.totalAmount);
        this.resetDraft();
        this.loadOrders();
        this.loadInventoryBatches();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  selectOrder(order: Order): void {
    if (this.selectedOrder()?.id === order.id) {
      this.closeDetail();
      return;
    }

    this.orderService.getOrder(order.id).subscribe({
      next: (detail) => {
        this.selectedOrder.set(detail);
        this.paidAmount.set(detail.totalAmount);
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  closeDetail(): void {
    this.selectedOrder.set(null);
  }

  openEditOrder(order: Order | OrderDetail): void {
    this.errorMessage.set('');
    this.editErrorMessage.set('');
    this.orderService.getOrder(order.id).subscribe({
      next: (detail) => this.editingOrder.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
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
        this.successMessage.set(this.languageService.translate('updateOrderSuccess'));
        this.editingOrder.set(null);
        this.selectedOrder.set(detail);
        this.paidAmount.set(detail.totalAmount);
        this.isSavingEdit.set(false);
        this.loadOrders();
      },
      error: (error: unknown) => {
        this.editErrorMessage.set(this.readError(error));
        this.isSavingEdit.set(false);
      }
    });
  }

  submitOrder(order: Order | OrderDetail): void {
    this.errorMessage.set('');
    this.orderService.submitOrder(order.id).subscribe({
      next: (response) => {
        this.successMessage.set(response.requiresDoctorApproval
          ? this.languageService.translate('submitPrescriptionOrderSuccess')
          : this.languageService.translate('submitOrderSuccess'));
        this.refreshAfterAction(order.id);
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  openCompleteOrder(order: Order | OrderDetail): void {
    this.errorMessage.set('');
    this.completingOrder.set(order);
    this.paidAmount.set(order.totalAmount);
  }

  closeCompleteOrder(): void {
    this.completingOrder.set(null);
    this.paidAmount.set(0);
  }

  completeOrder(order: Order | OrderDetail): void {
    if (this.paidAmount() < order.totalAmount) {
      this.errorMessage.set(this.languageService.translate('paidAmountTooLow'));
      return;
    }

    this.orderService.completeOrder(order.id, this.paidAmount()).subscribe({
      next: (detail) => {
        this.successMessage.set(this.languageService.translate('orderCompletedInventoryUpdated'));
        this.completingOrder.set(null);
        if (this.selectedOrder()?.id === detail.id) {
          this.selectedOrder.set(detail);
        }
        this.loadOrders();
        this.loadInventoryBatches();
      },
      error: (error: unknown) => this.errorMessage.set(this.readStockAwareError(error))
    });
  }

  cancelOrder(order: Order | OrderDetail): void {
    if (!confirm(this.languageService.translate('cancelOrderConfirm'))) {
      return;
    }

    this.orderService.cancelOrder(order.id, null).subscribe({
      next: (detail) => {
        this.successMessage.set(this.languageService.translate('cancelOrderSuccess'));
        if (this.selectedOrder()?.id === detail.id) {
          this.selectedOrder.set(detail);
        }
        this.loadOrders();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  openReceipt(order: Order | OrderDetail): void {
    window.open(`/store/orders/${order.id}/receipt`, '_blank', 'noopener,noreferrer');
  }

  canSubmit(order: Order | OrderDetail): boolean {
    return order.status === 'Draft';
  }

  canComplete(order: Order | OrderDetail): boolean {
    return order.status === 'Pending'
      && (order.prescriptionReviewStatus === 'NotRequired' || order.prescriptionReviewStatus === 'Approved');
  }

  canCancel(order: Order | OrderDetail): boolean {
    return order.status === 'Draft' || order.status === 'Pending';
  }

  canEditOrder(order: Order | OrderDetail): boolean {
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

  availableStock(productId: string): number | null {
    if (!this.inventoryLoaded()) {
      return null;
    }

    const now = new Date();
    return this.inventoryBatches()
      .filter((batch) => batch.productId === productId && batch.isActive && batch.quantity > 0 && new Date(batch.expiryDate) > now)
      .reduce((total, batch) => total + batch.quantity, 0);
  }

  isOutOfStock(productId: string): boolean {
    const available = this.availableStock(productId);
    return available !== null && available <= 0;
  }

  isLowStock(productId: string): boolean {
    const now = new Date();
    return this.inventoryBatches().some((batch) =>
      batch.productId === productId
      && batch.isActive
      && batch.quantity > 0
      && new Date(batch.expiryDate) > now
      && (batch.isLowStock || batch.quantity <= batch.lowStockThreshold));
  }

  hasNearExpiry(productId: string): boolean {
    const now = new Date();
    return this.inventoryBatches().some((batch) =>
      batch.productId === productId
      && batch.isActive
      && batch.quantity > 0
      && new Date(batch.expiryDate) > now
      && batch.isNearExpiry);
  }

  stockLabel(productId: string): string {
    const available = this.availableStock(productId);
    if (available === null) {
      return '-';
    }

    if (available <= 0) {
      return this.languageService.translate('outOfStock');
    }

    if (this.isLowStock(productId)) {
      return this.languageService.translate('lowStock');
    }

    return this.languageService.translate('inStock');
  }

  stockTone(productId: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    if (this.isOutOfStock(productId)) {
      return 'danger';
    }

    if (this.isLowStock(productId)) {
      return 'warning';
    }

    return 'success';
  }

  stockQuantityLabel(productId: string): string {
    const available = this.availableStock(productId);
    return available === null ? '-' : available.toString();
  }

  private refreshSelected(id: string): void {
    this.orderService.getOrder(id).subscribe({
      next: (detail) => {
        this.selectedOrder.set(detail);
        this.paidAmount.set(detail.totalAmount);
        this.loadOrders();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  private refreshAfterAction(id: string): void {
    if (this.selectedOrder()?.id === id) {
      this.refreshSelected(id);
      return;
    }

    this.loadOrders();
  }

  private resetDraft(): void {
    this.orderLines.set([]);
    this.customerMode.set('walkIn');
    this.customerName.set('');
    this.customerPhone.set('');
    this.customerAddress.set('');
    this.customerNote.set('');
    this.note.set('');
    this.patientClinicalNote.set('');
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private focusBarcode(): void {
    setTimeout(() => this.barcodeInput?.nativeElement.focus());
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

  private readStockAwareError(error: unknown): string {
    const message = this.readError(error);
    if (/stock|inventory|tồn kho/i.test(message)) {
      return this.languageService.translate('cannotCompleteInsufficientStock');
    }

    return message;
  }
}
