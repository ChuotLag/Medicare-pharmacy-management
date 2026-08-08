import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AdminDoctor } from '../../../core/models/admin-doctor.model';
import { AdminStore } from '../../../core/models/admin-store.model';
import { AdminDoctorService } from '../../../core/services/admin-doctor.service';
import { AdminStoreService } from '../../../core/services/admin-store.service';
import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './admin-dashboard-page.component.html',
  styleUrl: './admin-dashboard-page.component.css'
})
export class AdminDashboardPageComponent implements OnInit {
  private readonly storeService = inject(AdminStoreService);
  private readonly doctorService = inject(AdminDoctorService);
  private readonly languageService = inject(LanguageService);

  readonly stores = signal<AdminStore[]>([]);
  readonly doctors = signal<AdminDoctor[]>([]);
  readonly totalDoctors = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      stores: this.storeService.getStores(),
      doctors: this.doctorService.getDoctors({ page: 1, pageSize: 25 })
    }).subscribe({
      next: (result) => {
        this.stores.set(result.stores);
        this.doctors.set(result.doctors.items);
        this.totalDoctors.set(result.doctors.totalCount);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  activeStores(): number {
    return this.stores().filter((store) => store.isActive).length;
  }

  inactiveStores(): number {
    return this.stores().length - this.activeStores();
  }

  activeDoctors(): number {
    return this.doctors().filter((doctor) => doctor.isActive).length;
  }

  recentStores(): AdminStore[] {
    return this.stores().slice(0, 5);
  }

  recentDoctors(): AdminDoctor[] {
    return this.doctors().slice(0, 5);
  }

  statusLabel(isActive: boolean): string {
    return isActive ? this.languageService.translate('active') : this.languageService.translate('inactive');
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat(this.languageService.language() === 'vi' ? 'vi-VN' : 'en-US').format(value);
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
