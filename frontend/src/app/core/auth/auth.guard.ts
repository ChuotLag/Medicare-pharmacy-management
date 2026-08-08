import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { TokenService } from './token.service';

export const authGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  if (tokenService.token && tokenService.currentUser()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

export const roleGuard: CanActivateFn = (route) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const roles = route.data['roles'] as string[] | undefined;

  if (!tokenService.token || !tokenService.currentUser()) {
    return router.createUrlTree(['/login']);
  }

  if (!roles || tokenService.hasRole(roles)) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

export function homeForRole(role: string): string {
  switch (role) {
    case 'SystemAdmin':
      return '/admin/dashboard';
    case 'Doctor':
      return '/doctor/dashboard';
    case 'StoreOwner':
    case 'StoreStaff':
      return '/store/dashboard';
    default:
      return '/login';
  }
}
