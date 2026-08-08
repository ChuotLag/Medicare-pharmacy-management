import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  AdminDoctor,
  AdminDoctorCreateRequest,
  AdminDoctorUpdateRequest
} from '../../../core/models/admin-doctor.model';
import { AdminDoctorService } from '../../../core/services/admin-doctor.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

type DoctorFormMode = 'create' | 'edit';

@Component({
  selector: 'app-admin-doctors-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './admin-doctors-page.component.html',
  styleUrl: './admin-doctors-page.component.css'
})
export class AdminDoctorsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly doctorService = inject(AdminDoctorService);
  private readonly languageService = inject(LanguageService);

  readonly doctors = signal<AdminDoctor[]>([]);
  readonly selectedDoctor = signal<AdminDoctor | null>(null);
  readonly keyword = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(25);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<DoctorFormMode>('create');
  readonly editingDoctorId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly activeDoctorCount = computed(() => this.doctors().filter((doctor) => doctor.isActive).length);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    phoneNumber: [''],
    licenseNumber: [''],
    specialization: [''],
    isActive: [true]
  });

  ngOnInit(): void {
    this.loadDoctors();
  }

  loadDoctors(page = this.page()): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.page.set(page);

    this.doctorService
      .getDoctors({
        keyword: this.keyword().trim() || undefined,
        page: this.page(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (result) => {
          this.doctors.set(result.items);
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
    this.loadDoctors(1);
  }

  openCreate(): void {
    this.formMode.set('create');
    this.editingDoctorId.set(null);
    this.form.reset({ isActive: true });
    this.form.controls.email.enable();
    this.form.controls.password.setValidators(Validators.required);
    this.form.controls.password.updateValueAndValidity();
    this.successMessage.set('');
    this.errorMessage.set('');
    this.isFormOpen.set(true);
  }

  openEdit(doctor: AdminDoctor): void {
    this.formMode.set('edit');
    this.editingDoctorId.set(doctor.userId);
    this.form.reset({
      fullName: doctor.fullName,
      email: doctor.email,
      password: '',
      phoneNumber: doctor.phoneNumber ?? '',
      licenseNumber: doctor.licenseNumber ?? '',
      specialization: doctor.specialization ?? '',
      isActive: doctor.isActive
    });
    this.form.controls.email.disable();
    this.form.controls.password.clearValidators();
    this.form.controls.password.updateValueAndValidity();
    this.errorMessage.set('');
    this.successMessage.set('');
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editingDoctorId.set(null);
    this.form.reset({ isActive: true });
    this.form.controls.email.enable();
  }

  selectDoctor(doctor: AdminDoctor): void {
    this.selectedDoctor.set(doctor);
    this.doctorService.getDoctor(doctor.userId).subscribe({
      next: (detail) => this.selectedDoctor.set(detail),
      error: (error: unknown) => this.errorMessage.set(this.readError(error))
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    if (this.formMode() === 'edit') {
      this.updateDoctor();
      return;
    }

    const raw = this.form.getRawValue();
    const request: AdminDoctorCreateRequest = {
      fullName: raw.fullName.trim(),
      email: raw.email.trim(),
      password: raw.password,
      phoneNumber: this.optional(raw.phoneNumber),
      licenseNumber: this.optional(raw.licenseNumber),
      specialization: this.optional(raw.specialization)
    };

    this.doctorService.createDoctor(request).subscribe({
      next: () => this.afterSave(this.languageService.translate('adminDoctors.createSuccess')),
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  previousPage(): void {
    if (this.page() > 1) {
      this.loadDoctors(this.page() - 1);
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.loadDoctors(this.page() + 1);
    }
  }

  private updateDoctor(): void {
    const id = this.editingDoctorId();
    if (!id) {
      this.errorMessage.set(this.languageService.translate('genericError'));
      this.isSaving.set(false);
      return;
    }

    const raw = this.form.getRawValue();
    const request: AdminDoctorUpdateRequest = {
      fullName: raw.fullName.trim(),
      phoneNumber: this.optional(raw.phoneNumber),
      licenseNumber: this.optional(raw.licenseNumber),
      specialization: this.optional(raw.specialization),
      isActive: raw.isActive
    };

    this.doctorService.updateDoctor(id, request).subscribe({
      next: () => this.afterSave(this.languageService.translate('adminDoctors.updateSuccess')),
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  private afterSave(message: string): void {
    this.successMessage.set(message);
    this.isSaving.set(false);
    this.closeForm();
    this.loadDoctors();
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return this.languageService.translate('noPermission');
      }

      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }

      if (error.error?.message) {
        return error.error.message;
      }

      if (error.status === 0) {
        return this.languageService.translate('apiUnavailable');
      }
    }

    return this.languageService.translate('genericError');
  }
}
