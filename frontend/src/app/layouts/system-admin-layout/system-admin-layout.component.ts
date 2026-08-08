import { Component } from '@angular/core';

import { NavItem } from '../../shared/sidebar/sidebar.component';
import { ShellLayoutComponent } from '../shell-layout/shell-layout.component';

@Component({
  selector: 'app-system-admin-layout',
  standalone: true,
  imports: [ShellLayoutComponent],
  template: '<app-shell-layout [navItems]="navItems" searchPlaceholder="Tìm kiếm hệ thống..." />'
})
export class SystemAdminLayoutComponent {
  readonly navItems: NavItem[] = [
    { label: 'Tổng quan', labelKey: 'dashboard', icon: 'dashboard', route: '/admin/dashboard' },
    { label: 'Cửa hàng', labelKey: 'stores', icon: 'store', route: '/admin/stores' },
    { label: 'Bác sĩ', labelKey: 'doctors', icon: 'medical_services', route: '/admin/doctors' }
  ];
}
