import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LocationProvince {
  code: string;
  countryCode?: string;
  name: string;
  nameEn?: string;
  fullName: string;
  fullNameEn?: string;
  codeName?: string;
  administrativeUnit?: string;
  postcodePrefix?: string;
  defaultPostcode?: string;
}

export interface LocationWard {
  code: string;
  countryCode?: string;
  provinceCode: string;
  provinceName?: string;
  provinceFullName?: string;
  name: string;
  nameEn?: string;
  fullName: string;
  fullNameEn?: string;
  codeName?: string;
  administrativeUnit?: string;
  postcode?: string;
}

export interface LocationHamlet {
  id: number;
  code: string;
  countryCode?: string;
  wardCode: string;
  wardFullName?: string;
  provinceCode: string;
  provinceFullName?: string;
  name: string;
  hamletType: string;
  fullName: string;
  postcode?: string;
}

export interface LocationSelection {
  provinceCode: string;
  provinceName: string;
  provinceShortName: string;
  wardCode: string;
  wardName: string;
  hamletId?: number | null;
  hamletName: string;
  streetDetail: string;
  postcode: string;
  fullAddress: string;
}

export interface PostcodeLookupResult {
  postcode: string;
  provinces: LocationProvince[];
  wards: LocationWard[];
  hamlets: LocationHamlet[];
}

export interface LocationStats {
  service: string;
  countryCode: string;
  provincesCount: number;
  wardsCount: number;
  hamletsCount: number;
  datasetVersion: string;
  latestDecree: string;
  lastSyncedAt?: string;
  lastSyncSource?: string;
  structure: string;
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl + '/locations';

  private provincesCache: LocationProvince[] | null = null;
  private wardsCache = new Map<string, LocationWard[]>();

  getStats(): Observable<LocationStats> {
    return this.http.get<LocationStats>(`${this.baseUrl}/stats`);
  }

  getProvinces(q?: string): Observable<LocationProvince[]> {
    if (!q && this.provincesCache) return of(this.provincesCache);
    const url = q ? `${this.baseUrl}/provinces?q=${encodeURIComponent(q)}` : `${this.baseUrl}/provinces`;
    return this.http.get<LocationProvince[]>(url).pipe(
      tap(list => { if (!q) this.provincesCache = list; })
    );
  }

  getWards(provinceCode: string, q?: string): Observable<LocationWard[]> {
    if (!q && this.wardsCache.has(provinceCode)) return of(this.wardsCache.get(provinceCode)!);
    const url = q
      ? `${this.baseUrl}/provinces/${encodeURIComponent(provinceCode)}/wards?q=${encodeURIComponent(q)}`
      : `${this.baseUrl}/provinces/${encodeURIComponent(provinceCode)}/wards`;
    return this.http.get<LocationWard[]>(url).pipe(
      tap(list => { if (!q) this.wardsCache.set(provinceCode, list); })
    );
  }

  getHamlets(wardCode: string, q?: string): Observable<LocationHamlet[]> {
    const url = q
      ? `${this.baseUrl}/wards/${encodeURIComponent(wardCode)}/hamlets?q=${encodeURIComponent(q)}`
      : `${this.baseUrl}/wards/${encodeURIComponent(wardCode)}/hamlets`;
    return this.http.get<LocationHamlet[]>(url);
  }

  createHamlet(payload: { wardCode: string; name: string; hamletType?: string; postcode?: string }): Observable<LocationHamlet> {
    return this.http.post<LocationHamlet>(`${this.baseUrl}/hamlets`, payload);
  }

  lookupPostcode(postcode: string): Observable<PostcodeLookupResult> {
    return this.http.get<PostcodeLookupResult>(`${this.baseUrl}/postcode/${encodeURIComponent(postcode)}`);
  }

  syncLatest(source: 'GITHUB' | 'LOCAL' = 'GITHUB'): Observable<any> {
    this.provincesCache = null;
    this.wardsCache.clear();
    return this.http.post(`${this.baseUrl}/sync?source=${source}`, {});
  }
}
