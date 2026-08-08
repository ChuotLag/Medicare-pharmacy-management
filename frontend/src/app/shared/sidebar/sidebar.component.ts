import { Component, Input, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { TranslatePipe } from '../pipes/translate.pipe';

export interface NavItem {
  label: string;
  labelKey?: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <aside>
      <div class="brand">
        <div class="brand-icon"><span class="material-symbols-outlined">medical_services</span></div>
        <div>
          <strong>MediCare</strong>
          <span>Pharmacy Management</span>
        </div>
      </div>
      <nav>
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: false }">
            <span class="material-symbols-outlined">{{ item.icon }}</span>
            <span>{{ item.labelKey ? (item.labelKey | translate) : item.label }}</span>
          </a>
        }
      </nav>
      <button class="logout" type="button" (click)="logout()">
        <span class="material-symbols-outlined">logout</span>
        <span>{{ 'logout' | translate }}</span>
      </button>
    </aside>
  `,
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Input() navItems: NavItem[] = [];

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
