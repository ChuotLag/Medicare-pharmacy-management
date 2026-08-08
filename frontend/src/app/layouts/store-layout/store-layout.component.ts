import { Component } from '@angular/core';

import { NavItem } from '../../shared/sidebar/sidebar.component';
import { ShellLayoutComponent } from '../shell-layout/shell-layout.component';

@Component({
  selector: 'app-store-layout',
  standalone: true,
  imports: [ShellLayoutComponent],
  template: '<app-shell-layout [navItems]="navItems" searchPlaceholder="Tìm thuốc, đơn hàng, khách hàng..." />'
})
export class StoreLayoutComponent {
  readonly navItems: NavItem[] = [
    { label: 'Tổng quan', labelKey: 'dashboard', icon: 'dashboard', route: '/store/dashboard' },
    { label: 'Danh mục', labelKey: 'categories', icon: 'category', route: '/store/categories' },
    { label: 'Sản phẩm', labelKey: 'products', icon: 'inventory_2', route: '/store/products' },
    { label: 'Tồn kho', labelKey: 'inventory', icon: 'warehouse', route: '/store/inventory' },
    { label: 'Khách hàng', labelKey: 'customers', icon: 'group', route: '/store/customers' },
    { label: 'Đơn hàng', labelKey: 'orders', icon: 'point_of_sale', route: '/store/pos' },
    { label: 'Đơn thuốc', labelKey: 'prescriptions', icon: 'prescriptions', route: '/store/prescriptions' },
    { label: 'Hóa đơn điện tử', labelKey: 'electronicInvoices', icon: 'receipt_long', route: '/store/electronic-invoices' },
    { label: 'Báo cáo', labelKey: 'reports', icon: 'analytics', route: '/store/reports' },
    { label: 'Cài đặt cửa hàng', labelKey: 'storeSettings', icon: 'settings', route: '/store/settings' }
  ];
}
