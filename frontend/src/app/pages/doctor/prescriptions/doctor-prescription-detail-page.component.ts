import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { DoctorPrescriptionDetail } from '../../../core/models/doctor-prescription.model';
import { DoctorPrescriptionService } from '../../../core/services/doctor-prescription.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'app-doctor-prescription-detail-page',
  standalone: true,
  imports: [FormsModule, RouterLink, PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './doctor-prescription-detail-page.component.html',
  styleUrl: './doctor-prescriptions-page.component.css'
})
export class DoctorPrescriptionDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly prescriptionService = inject(DoctorPrescriptionService);
  private readonly languageService = inject(LanguageService);

  readonly prescription = signal<DoctorPrescriptionDetail | null>(null);
  readonly doctorNote = signal('');
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  ngOnInit(): void {
    this.loadDetail();
  }

  loadDetail(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.prescriptionService.getDetail(id).subscribe({
      next: (detail) => {
        this.prescription.set(detail);
        this.doctorNote.set(detail.doctorNote ?? '');
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  approve(): void {
    const prescription = this.prescription();
    if (!prescription || !this.canReview(prescription)) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.prescriptionService.approve(prescription.prescriptionId, { doctorNote: this.optional(this.doctorNote()) }).subscribe({
      next: (detail) => {
        this.prescription.set(detail);
        this.doctorNote.set(detail.doctorNote ?? '');
        this.successMessage.set(this.languageService.translate('approvePrescriptionSuccess'));
        this.isSaving.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  reject(): void {
    const prescription = this.prescription();
    if (!prescription || !this.canReview(prescription)) {
      return;
    }

    if (!this.doctorNote().trim()) {
      this.errorMessage.set(this.languageService.translate('doctorNoteRequired'));
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.prescriptionService.reject(prescription.prescriptionId, { doctorNote: this.doctorNote().trim() }).subscribe({
      next: (detail) => {
        this.prescription.set(detail);
        this.doctorNote.set(detail.doctorNote ?? '');
        this.successMessage.set(this.languageService.translate('rejectPrescriptionSuccess'));
        this.isSaving.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  canReview(prescription: DoctorPrescriptionDetail): boolean {
    return prescription.reviewStatus === 'PendingDoctorApproval';
  }

  statusLabel(status: string): string {
    return this.languageService.translateStatus(status);
  }

  statusTone(status: string): StatusTone {
    if (status === 'Approved' || status === 'Completed') return 'success';
    if (status === 'PendingDoctorApproval' || status === 'Pending') return 'warning';
    if (status === 'Rejected' || status === 'Cancelled') return 'danger';
    if (status === 'NotRequired') return 'neutral';
    return 'info';
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(new Date(value)) : '-';
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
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
