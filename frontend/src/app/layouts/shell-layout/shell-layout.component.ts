import { Component, Input } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NavItem, SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/topbar/topbar.component';

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <app-sidebar [navItems]="navItems" />
    <app-topbar [searchPlaceholder]="searchPlaceholder" />
    <main>
      <router-outlet />
    </main>
  `,
  styleUrl: './shell-layout.component.css'
})
export class ShellLayoutComponent {
  @Input() navItems: NavItem[] = [];
  @Input() searchPlaceholder = 'Tìm kiếm trong MediCare...';
}
