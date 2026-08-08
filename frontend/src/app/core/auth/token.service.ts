import { Injectable, signal } from '@angular/core';

import { CurrentUser } from './auth.models';

const tokenKey = 'medicare.accessToken';
const userKey = 'medicare.currentUser';

@Injectable({ providedIn: 'root' })
export class TokenService {
  readonly currentUser = signal<CurrentUser | null>(this.readUser());

  get token(): string | null {
    return localStorage.getItem(tokenKey);
  }

  setSession(token: string, user: CurrentUser): void {
    localStorage.setItem(tokenKey, token);
    localStorage.setItem(userKey, JSON.stringify(user));
    this.currentUser.set(user);
  }

  clear(): void {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    this.currentUser.set(null);
  }

  hasRole(roles: string[]): boolean {
    const role = this.currentUser()?.role;
    return !!role && roles.includes(role);
  }

  private readUser(): CurrentUser | null {
    const raw = localStorage.getItem(userKey);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as CurrentUser;
    } catch {
      localStorage.removeItem(userKey);
      return null;
    }
  }
}
