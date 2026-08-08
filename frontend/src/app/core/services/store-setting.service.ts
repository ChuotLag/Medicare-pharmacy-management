import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { StoreSetting, StoreSettingUpdateRequest } from '../models/store-setting.model';

@Injectable({ providedIn: 'root' })
export class StoreSettingService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/store/settings';

  getSettings(): Observable<StoreSetting> {
    return this.http.get<StoreSetting>(this.endpoint);
  }

  updateSettings(request: StoreSettingUpdateRequest): Observable<StoreSetting> {
    return this.http.put<StoreSetting>(this.endpoint, request);
  }
}
