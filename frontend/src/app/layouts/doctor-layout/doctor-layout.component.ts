import { Component } from '@angular/core';

import { NavItem } from '../../shared/sidebar/sidebar.component';
import { ShellLayoutComponent } from '../shell-layout/shell-layout.component';

@Component({
  selector: 'app-doctor-layout',
  standalone: true,
  imports: [ShellLayoutComponent],
  template: '<app-shell-layout [navItems]="navItems" searchPlaceholder="Tìm kiếm đơn thuốc..." />'
})
export class DoctorLayoutComponent {
  readonly navItems: NavItem[] = [
    { label: 'Tổng quan', labelKey: 'dashboard', icon: 'dashboard', route: '/doctor/dashboard' },
    { label: 'Đơn thuốc', labelKey: 'prescriptions', icon: 'prescriptions', route: '/doctor/prescriptions/pending' },
    { label: 'Lịch sử', labelKey: 'orderHistory', icon: 'history', route: '/doctor/prescriptions/history' }
  ];
}
