import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { TokenService } from '../../../core/auth/token.service';
import { StoreSetting } from '../../../core/models/store-setting.model';
import { LanguageService } from '../../../core/services/language.service';
import { StoreSettingService } from '../../../core/services/store-setting.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-store-settings-page',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './store-settings-page.component.html',
  styleUrl: './store-settings-page.component.css'
})
export class StoreSettingsPageComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly settingService = inject(StoreSettingService);
  private readonly tokenService = inject(TokenService);
  private readonly languageService = inject(LanguageService);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly currentSetting = signal<StoreSetting | null>(null);
  readonly canEdit = this.tokenService.hasRole(['StoreOwner']);

  readonly form = this.formBuilder.nonNullable.group({
    storeDisplayName: ['', Validators.required],
    storeAddress: [''],
    storePhoneNumber: [''],
    storeEmail: ['', Validators.email],
    taxCode: [''],
    licenseNumber: [''],
    logoUrl: [''],
    receiptFooter: [''],
    receiptNote: [''],
    lowStockDefaultThreshold: [0, Validators.min(0)],
    nearExpiryWarningDays: [60, Validators.min(1)]
  });

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.settingService.getSettings().subscribe({
      next: (setting) => {
        this.currentSetting.set(setting);
        this.form.reset({
          storeDisplayName: setting.storeDisplayName,
          storeAddress: setting.storeAddress ?? '',
          storePhoneNumber: setting.storePhoneNumber ?? '',
          storeEmail: setting.storeEmail ?? '',
          taxCode: setting.taxCode ?? '',
          licenseNumber: setting.licenseNumber ?? '',
          logoUrl: setting.logoUrl ?? '',
          receiptFooter: setting.receiptFooter ?? '',
          receiptNote: setting.receiptNote ?? '',
          lowStockDefaultThreshold: setting.lowStockDefaultThreshold ?? 0,
          nearExpiryWarningDays: setting.nearExpiryWarningDays
        });
        if (!this.canEdit) this.form.disable();
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(this.readError(error));
        this.isLoading.set(false);
      }
    });
  }

  save(): void {
    if (!this.canEdit) {
      this.errorMessage.set(this.languageService.translate('storeSettingsNoPermission'));
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(this.languageService.translate('validationError'));
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    const value = this.form.getRawValue();
    this.settingService.updateSettings({
      storeDisplayName: value.storeDisplayName.trim(),
      storeAddress: this.optional(value.storeAddress),
      storePhoneNumber: this.optional(value.storePhoneNumber),
      storeEmail: this.optional(value.storeEmail),
      taxCode: this.optional(value.taxCode),
      licenseNumber: this.optional(value.licenseNumber),
      logoUrl: this.optional(value.logoUrl),
      receiptFooter: this.optional(value.receiptFooter),
      receiptNote: this.optional(value.receiptNote),
      lowStockDefaultThreshold: value.lowStockDefaultThreshold,
      nearExpiryWarningDays: value.nearExpiryWarningDays
    }).subscribe({
      next: (setting) => {
        this.currentSetting.set(setting);
        this.successMessage.set(this.languageService.translate('storeSettingsUpdateSuccess'));
        this.isSaving.set(false);
      },
      error: (error) => {
        this.errorMessage.set(this.readError(error));
        this.isSaving.set(false);
      }
    });
  }

  private optional(value: string): string | null {
    const trimmed = value.trim();
    return trimmed || null;
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return this.languageService.translate('storeSettingsNoPermission');
      if (error.error?.message) return error.error.message;
      if (error.status === 0) return this.languageService.translate('apiUnavailable');
    }
    return this.languageService.translate('genericError');
  }
}
