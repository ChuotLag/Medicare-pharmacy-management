import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { InventoryAlert } from '../../../core/models/inventory.model';
import { Order } from '../../../core/models/order.model';
import { RevenueByDay, RevenueSummary, TopProduct } from '../../../core/models/report.model';
import { CustomerService } from '../../../core/services/customer.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { LanguageService } from '../../../core/services/language.service';
import { OrderService } from '../../../core/services/order.service';
import { ReportService } from '../../../core/services/report.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'app-store-dashboard-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-dashboard-page.component.html',
  styleUrl: './store-dashboard-page.component.css'
})
export class StoreDashboardPageComponent implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly inventoryService = inject(InventoryService);
  private readonly orderService = inject(OrderService);
  private readonly customerService = inject(CustomerService);
  private readonly languageService = inject(LanguageService);

  readonly todaySummary = signal<RevenueSummary | null>(null);
  readonly monthSummary = signal<RevenueSummary | null>(null);
  readonly revenueByDay = signal<RevenueByDay[]>([]);
  readonly topProducts = signal<TopProduct[]>([]);
  readonly recentOrders = signal<Order[]>([]);
  readonly lowStock = signal<InventoryAlert[]>([]);
  readonly nearExpiry = signal<InventoryAlert[]>([]);
  readonly pendingPrescriptionOrders = signal<Order[]>([]);
  readonly customerCount = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const today = this.toDateInput(new Date());

    forkJoin({
      todaySummary: this.reportService.getRevenueSummary({ fromDate: today, toDate: today }),
      monthSummary: this.reportService.getRevenueSummary(),
      revenueByDay: this.reportService.getRevenueByDay(),
      topProducts: this.reportService.getTopProducts({}, 5),
      ordersSummary: this.reportService.getOrdersSummary(),
      recentOrders: this.orderService.getOrders({ page: 1, pageSize: 5 }),
      pendingPrescriptionOrders: this.orderService.getOrders({ prescriptionReviewStatus: 'PendingDoctorApproval', page: 1, pageSize: 5 }),
      customers: this.customerService.getCustomers({ page: 1, pageSize: 1 }),
      lowStock: this.inventoryService.getLowStock(),
      nearExpiry: this.inventoryService.getNearExpiry(60)
    }).subscribe({
      next: (result) => {
        this.todaySummary.set(result.todaySummary);
        this.monthSummary.set(result.monthSummary);
        this.revenueByDay.set(result.revenueByDay);
        this.topProducts.set(result.topProducts);
        this.recentOrders.set(result.recentOrders.items);
        this.pendingPrescriptionOrders.set(result.pendingPrescriptionOrders.items);
        this.customerCount.set(result.customers.totalCount);
        this.lowStock.set(result.lowStock);
        this.nearExpiry.set(result.nearExpiry);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  completedOrders(): number {
    return this.monthSummary()?.completedOrderCount ?? 0;
  }

  cancelledOrders(): number {
    return this.monthSummary()?.cancelledOrderCount ?? 0;
  }

  pendingOrders(): number {
    return this.recentOrders().filter((order) => order.status === 'Pending').length;
  }

  maxDailyRevenue(): number {
    return Math.max(...this.revenueByDay().map((item) => item.totalRevenue), 0);
  }

  revenuePercent(value: number): number {
    const max = this.maxDailyRevenue();
    return max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): StatusTone {
    if (status === 'Completed' || status === 'Approved' || status === 'NotRequired') return 'success';
    if (status === 'Pending' || status === 'PendingDoctorApproval') return 'warning';
    if (status === 'Cancelled' || status === 'Rejected') return 'danger';
    return 'info';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat(this.locale(), { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat(this.locale()).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat(this.locale()).format(new Date(value)) : '-';
  }

  private locale(): string {
    return this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US';
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return this.languageService.translate('noPermission');
      if (error.status === 404) return this.languageService.translate('notFound');
      if (typeof error.error === 'string' && error.error.trim()) return error.error;
      if (error.error?.message) return error.error.message;
      if (error.status === 0) return this.languageService.translate('apiUnavailable');
    }
    return this.languageService.translate('genericError');
  }
}
