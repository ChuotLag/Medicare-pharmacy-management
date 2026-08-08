import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { OrderDetail, OrderUpdateRequest } from '../../../core/models/order.model';
import { Product } from '../../../core/models/product.model';
import { LanguageService } from '../../../core/services/language.service';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';

interface EditLine {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-store-order-edit-modal',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent, TranslatePipe, UiButtonComponent],
  templateUrl: './store-order-edit-modal.component.html',
  styleUrl: './store-order-edit-modal.component.css'
})
export class StoreOrderEditModalComponent implements OnChanges {
  private readonly languageService = inject(LanguageService);

  @Input() order: OrderDetail | null = null;
  @Input() products: Product[] = [];
  @Input() isSaving = false;
  @Input() errorMessage = '';

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<OrderUpdateRequest>();

  readonly customerMode = signal<'walkIn' | 'info'>('walkIn');
  readonly customerName = signal('');
  readonly customerPhone = signal('');
  readonly customerAddress = signal('');
  readonly customerNote = signal('');
  readonly note = signal('');
  readonly patientClinicalNote = signal('');
  readonly selectedProductId = signal('');
  readonly lines = signal<EditLine[]>([]);
  readonly validationMessage = signal('');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['order'] && this.order) {
      this.resetFromOrder(this.order);
    }
  }

  get totalAmount(): number {
    return this.lines().reduce((total, line) => total + line.product.price * line.quantity, 0);
  }

  get hasPrescriptionWarning(): boolean {
    return this.order?.prescriptionReviewStatus === 'PendingDoctorApproval';
  }

  get translatedErrorMessage(): string {
    if (this.errorMessage === 'Pending orders cannot have items updated.') {
      return this.languageService.translate('pendingOrderUpdateBackendFixRequired');
    }

    if (this.isRawServerError(this.errorMessage)) {
      return this.languageService.translate('updateOrderFailed');
    }

    return this.errorMessage;
  }

  addSelectedProduct(): void {
    const product = this.products.find((item) => item.id === this.selectedProductId());
    if (!product) {
      return;
    }

    this.addProduct(product);
    this.selectedProductId.set('');
  }

  changeQuantity(productId: string, delta: number): void {
    this.lines.set(this.lines()
      .map((line) => line.product.id === productId ? { ...line, quantity: Math.max(1, line.quantity + delta) } : line));
  }

  removeLine(productId: string): void {
    this.lines.set(this.lines().filter((line) => line.product.id !== productId));
  }

  submit(): void {
    this.validationMessage.set('');

    if (this.lines().length === 0) {
      this.validationMessage.set('orderItemsRequired');
      return;
    }

    if (this.customerMode() === 'info' && !this.customerName().trim() && !this.customerPhone().trim()) {
      this.validationMessage.set('customerNameOrPhoneRequired');
      return;
    }

    this.saved.emit({
      customerId: this.customerMode() === 'info' ? this.order?.customerId ?? null : null,
      customerName: this.customerMode() === 'info' ? this.optional(this.customerName()) : null,
      customerPhone: this.customerMode() === 'info' ? this.optional(this.customerPhone()) : null,
      customerAddress: this.customerMode() === 'info' ? this.optional(this.customerAddress()) : null,
      customerNote: this.customerMode() === 'info' ? this.optional(this.customerNote()) : null,
      note: this.optional(this.note()),
      patientClinicalNote: this.optional(this.patientClinicalNote()),
      items: this.lines()
        .filter((line) => line.product.id && line.quantity > 0)
        .map((line) => ({ productId: line.product.id, quantity: line.quantity }))
    });
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  private resetFromOrder(order: OrderDetail): void {
    this.customerMode.set(order.customerId || order.customerPhone || order.customerAddress ? 'info' : 'walkIn');
    this.customerName.set(order.customerName ?? '');
    this.customerPhone.set(order.customerPhone ?? '');
    this.customerAddress.set(order.customerAddress ?? '');
    this.customerNote.set('');
    this.note.set(order.note ?? '');
    this.patientClinicalNote.set(order.patientClinicalNote ?? '');
    this.validationMessage.set('');
    this.selectedProductId.set('');
    this.lines.set(order.items.map((item) => ({
      product: this.resolveProduct(item.productId, item.productName, item.unitPrice, item.isPrescriptionRequired),
      quantity: item.quantity
    })));
  }

  private addProduct(product: Product): void {
    const existing = this.lines().find((line) => line.product.id === product.id);
    if (existing) {
      existing.quantity += 1;
      this.lines.set([...this.lines()]);
      return;
    }

    this.lines.set([...this.lines(), { product, quantity: 1 }]);
  }

  private resolveProduct(productId: string, productName: string, unitPrice: number, isPrescriptionRequired: boolean): Product {
    return this.products.find((product) => product.id === productId) ?? {
      id: productId,
      name: productName,
      description: null,
      price: unitPrice,
      imageUrl: null,
      barcode: null,
      categoryId: '',
      categoryName: '',
      isActive: true,
      isPrescriptionRequired,
      createdAt: '',
      updatedAt: ''
    };
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private isRawServerError(value: string): boolean {
    return value.includes('DbUpdateConcurrencyException')
      || value.includes('Microsoft.EntityFrameworkCore')
      || value.includes('<!DOCTYPE html')
      || value.includes('\n   at ')
      || value.length > 400;
  }
}
