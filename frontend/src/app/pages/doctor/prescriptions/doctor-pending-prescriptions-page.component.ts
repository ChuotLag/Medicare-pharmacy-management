import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { DoctorPrescriptionListItem } from '../../../core/models/doctor-prescription.model';
import { DoctorPrescriptionService } from '../../../core/services/doctor-prescription.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-doctor-pending-prescriptions-page',
  standalone: true,
  imports: [FormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './doctor-pending-prescriptions-page.component.html',
  styleUrl: './doctor-prescriptions-page.component.css'
})
export class DoctorPendingPrescriptionsPageComponent implements OnInit {
  private readonly prescriptionService = inject(DoctorPrescriptionService);
  private readonly languageService = inject(LanguageService);

  readonly items = signal<DoctorPrescriptionListItem[]>([]);
  readonly keyword = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadPending();
  }

  loadPending(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.prescriptionService.getPending({
      keyword: this.keyword().trim() || undefined,
      page: this.page(),
      pageSize: this.pageSize()
    }).subscribe({
      next: (result) => {
        this.items.set(result.items);
        this.page.set(result.page);
        this.pageSize.set(result.pageSize);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(result.totalPages);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  search(): void {
    this.loadPending(1);
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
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
