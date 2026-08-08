import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DoctorPrescriptionListItem } from '../../../core/models/doctor-prescription.model';
import { DoctorPrescriptionService } from '../../../core/services/doctor-prescription.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-doctor-dashboard-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './doctor-dashboard-page.component.html',
  styleUrl: './doctor-dashboard-page.component.css'
})
export class DoctorDashboardPageComponent implements OnInit {
  private readonly prescriptionService = inject(DoctorPrescriptionService);
  private readonly languageService = inject(LanguageService);

  readonly pendingItems = signal<DoctorPrescriptionListItem[]>([]);
  readonly pendingCount = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.prescriptionService.getPending({ page: 1, pageSize: 5 }).subscribe({
      next: (result) => {
        this.pendingItems.set(result.items);
        this.pendingCount.set(result.totalCount);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  latestPending(): DoctorPrescriptionListItem | null {
    return this.pendingItems()[0] ?? null;
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(new Date(value)) : '-';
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
