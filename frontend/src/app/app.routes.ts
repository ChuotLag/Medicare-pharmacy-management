import { Routes } from '@angular/router';

import { authGuard, roleGuard } from './core/auth/auth.guard';

const adminRoles = ['SystemAdmin'];
const storeRoles = ['StoreOwner', 'StoreStaff'];
const doctorRoles = ['Doctor'];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: '',
    loadComponent: () => import('./layouts/auth-layout/auth-layout.component').then((m) => m.AuthLayoutComponent),
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/login/login-page.component').then((m) => m.LoginPageComponent)
      }
    ]
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: adminRoles },
    loadComponent: () => import('./layouts/system-admin-layout/system-admin-layout.component').then((m) => m.SystemAdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/system-admin/dashboard/admin-dashboard-page.component').then((m) => m.AdminDashboardPageComponent)
      },
      {
        path: 'stores',
        loadComponent: () =>
          import('./pages/system-admin/stores/admin-stores-page.component').then((m) => m.AdminStoresPageComponent)
      },
      {
        path: 'stores/:id',
        loadComponent: () =>
          import('./pages/system-admin/stores/admin-store-detail-page.component').then((m) => m.AdminStoreDetailPageComponent)
      },
      {
        path: 'doctors',
        loadComponent: () =>
          import('./pages/system-admin/doctors/admin-doctors-page.component').then((m) => m.AdminDoctorsPageComponent)
      },
      {
        path: 'doctors/:id',
        loadComponent: () =>
          import('./pages/system-admin/doctors/admin-doctor-detail-page.component').then((m) => m.AdminDoctorDetailPageComponent)
      }
    ]
  },
  {
    path: 'store',
    canActivate: [authGuard, roleGuard],
    data: { roles: storeRoles },
    loadComponent: () => import('./layouts/store-layout/store-layout.component').then((m) => m.StoreLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/store/dashboard/store-dashboard-page.component').then((m) => m.StoreDashboardPageComponent)
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./pages/store/categories/store-categories-page.component').then((m) => m.StoreCategoriesPageComponent)
      },
      {
        path: 'categories/:id',
        loadComponent: () =>
          import('./pages/store/categories/store-category-detail-page.component').then((m) => m.StoreCategoryDetailPageComponent)
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./pages/store/products/store-products-page.component').then((m) => m.StoreProductsPageComponent)
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./pages/store/products/store-product-detail-page.component').then((m) => m.StoreProductDetailPageComponent)
      },
      {
        path: 'inventory',
        loadComponent: () =>
          import('./pages/store/inventory/store-inventory-page.component').then((m) => m.StoreInventoryPageComponent)
      },
      {
        path: 'inventory/:id',
        loadComponent: () =>
          import('./pages/store/inventory/store-inventory-detail-page.component').then((m) => m.StoreInventoryDetailPageComponent)
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./pages/store/customers/store-customers-page.component').then((m) => m.StoreCustomersPageComponent)
      },
      {
        path: 'customers/:id',
        loadComponent: () =>
          import('./pages/store/customers/store-customer-detail-page.component').then((m) => m.StoreCustomerDetailPageComponent)
      },
      {
        path: 'pos',
        loadComponent: () => import('./pages/store/pos/store-pos-page.component').then((m) => m.StorePosPageComponent)
      },
      { path: 'orders', redirectTo: 'pos' },
      {
        path: 'orders/:id/receipt',
        loadComponent: () => import('./pages/store/pos/store-order-receipt-page.component').then((m) => m.StoreOrderReceiptPageComponent)
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./pages/store/pos/store-order-detail-page.component').then((m) => m.StoreOrderDetailPageComponent)
      },
      {
        path: 'prescriptions',
        loadComponent: () =>
          import('./pages/store/prescriptions/store-prescriptions-page.component').then((m) => m.StorePrescriptionsPageComponent)
      },
      {
        path: 'prescriptions/:id',
        loadComponent: () => import('./pages/store/pos/store-order-detail-page.component').then((m) => m.StoreOrderDetailPageComponent)
      },
      {
        path: 'electronic-invoices',
        loadComponent: () =>
          import('./pages/store/electronic-invoices/store-electronic-invoices-page.component').then((m) => m.StoreElectronicInvoicesPageComponent)
      },
      {
        path: 'electronic-invoices/:id',
        loadComponent: () =>
          import('./pages/store/electronic-invoices/store-electronic-invoice-detail-page.component').then((m) => m.StoreElectronicInvoiceDetailPageComponent)
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/store/reports/store-reports-page.component').then((m) => m.StoreReportsPageComponent)
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/store/settings/store-settings-page.component').then((m) => m.StoreSettingsPageComponent)
      }
    ]
  },
  {
    path: 'doctor',
    canActivate: [authGuard, roleGuard],
    data: { roles: doctorRoles },
    loadComponent: () => import('./layouts/doctor-layout/doctor-layout.component').then((m) => m.DoctorLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/doctor/dashboard/doctor-dashboard-page.component').then((m) => m.DoctorDashboardPageComponent)
      },
      {
        path: 'prescriptions/pending',
        loadComponent: () =>
          import('./pages/doctor/prescriptions/doctor-pending-prescriptions-page.component').then((m) => m.DoctorPendingPrescriptionsPageComponent)
      },
      {
        path: 'prescriptions/history',
        loadComponent: () =>
          import('./pages/doctor/prescriptions/doctor-prescription-history-page.component').then((m) => m.DoctorPrescriptionHistoryPageComponent)
      },
      {
        path: 'prescriptions/:id',
        loadComponent: () =>
          import('./pages/doctor/prescriptions/doctor-prescription-detail-page.component').then((m) => m.DoctorPrescriptionDetailPageComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
