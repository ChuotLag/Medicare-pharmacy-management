import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthResponse, LoginRequest } from './auth.models';
import { TokenService } from './token.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly apiBaseUrl = '/api';

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBaseUrl}/Auth/login`, request).pipe(
      tap((response) => this.tokenService.setSession(response.accessToken, response.user))
    );
  }

  logout(): void {
    this.tokenService.clear();
  }
}
