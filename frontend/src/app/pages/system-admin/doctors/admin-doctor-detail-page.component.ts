import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AdminDoctor } from '../../../core/models/admin-doctor.model';
import { AdminDoctorService } from '../../../core/services/admin-doctor.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-admin-doctor-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  template: `
    <div class="detail-layout">
      <app-page-header eyebrow="SystemAdmin" [title]="'doctors' | translate" [description]="'detail' | translate" actionLabel="" />
      <div class="detail-toolbar"><app-ui-button variant="secondary" icon="arrow_back" (click)="back()">{{ 'back' | translate }}</app-ui-button></div>
      @if (isLoading()) {
        <div class="state">{{ 'loadingData' | translate }}</div>
      } @else if (errorMessage()) {
        <div class="alert error">{{ errorMessage() }}</div>
      } @else if (doctor(); as item) {
        <app-ui-card [title]="item.fullName" [subtitle]="item.email" icon="stethoscope">
          <div class="detail-card-grid">
            <div class="detail-field"><span>{{ 'fullName' | translate }}</span><strong>{{ item.fullName }}</strong></div>
            <div class="detail-field"><span>Email</span><strong>{{ item.email }}</strong></div>
            <div class="detail-field"><span>{{ 'phoneNumber' | translate }}</span><strong>{{ item.phoneNumber || '-' }}</strong></div>
            <div class="detail-field"><span>License</span><strong>{{ item.licenseNumber || '-' }}</strong></div>
            <div class="detail-field"><span>Specialization</span><strong>{{ item.specialization || '-' }}</strong></div>
            <div class="detail-field"><span>{{ 'activeStatus' | translate }}</span><app-status-badge [label]="item.isActive ? ('active' | translate) : ('inactive' | translate)" [tone]="item.isActive ? 'success' : 'neutral'" /></div>
          </div>
        </app-ui-card>
      }
    </div>
  `
})
export class AdminDoctorDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly doctorService = inject(AdminDoctorService);
  private readonly languageService = inject(LanguageService);

  readonly doctor = signal<AdminDoctor | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set(this.languageService.translate('notFound'));
      return;
    }

    this.isLoading.set(true);
    this.doctorService.getDoctor(id).subscribe({
      next: (doctor) => {
        this.doctor.set(doctor);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 404 ? this.languageService.translate('notFound') : this.languageService.translate('genericError'));
        this.isLoading.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/admin/doctors']);
  }
}
