import { Component, Input, inject } from '@angular/core';

import { TokenService } from '../../core/auth/token.service';
import { AppLanguage, LanguageService } from '../../core/services/language.service';
import { TranslatePipe } from '../pipes/translate.pipe';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header>
      <div class="search">
        <span class="material-symbols-outlined">search</span>
        <input [placeholder]="searchPlaceholder" />
      </div>
      <div class="right">
        <span class="store-badge">{{ storeLabel }}</span>
        <label class="language-select">
          <span>{{ 'language' | translate }}</span>
          <select [value]="languageService.language()" (change)="setLanguage($any($event.target).value)">
            <option value="vi">{{ 'vietnamese' | translate }}</option>
            <option value="en">{{ 'english' | translate }}</option>
          </select>
        </label>
        <button class="icon-button" type="button"><span class="material-symbols-outlined">notifications</span></button>
        <div class="profile">
          <div class="avatar">{{ initials }}</div>
          <div>
            <strong>{{ userName }}</strong>
            <span>{{ roleLabel }}</span>
          </div>
        </div>
      </div>
    </header>
  `,
  styleUrl: './topbar.component.css'
})
export class TopbarComponent {
  private readonly tokenService = inject(TokenService);
  readonly languageService = inject(LanguageService);

  @Input() searchPlaceholder = this.languageService.translate('searchPlaceholder');

  get userName(): string {
    return this.tokenService.currentUser()?.fullName ?? 'MediCare User';
  }

  get roleLabel(): string {
    return this.tokenService.currentUser()?.role ?? 'Guest';
  }

  get storeLabel(): string {
    const store = this.tokenService.currentUser()?.stores?.find((item) => item.isDefault)
      ?? this.tokenService.currentUser()?.stores?.[0];
    return store?.storeName ?? this.languageService.translate('system');
  }

  get initials(): string {
    return this.userName
      .split(' ')
      .filter(Boolean)
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  setLanguage(language: AppLanguage): void {
    this.languageService.setLanguage(language);
  }
}
