import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { DashboardFilters } from './dashboard-filter.service';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  /** legacy endpoint (kept) */
  getStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/stats`);
  }

  getActivities(limit?: number): Observable<any> {
    let url = `${environment.apiUrl}/activities`;
    if (limit) {
      url += `?limit=${limit}`;
    }
    return this.http.get<any>(url);
  }

  /** Whole Super Admin dashboard, filtered by Edit Dashboard values. */
  getSuperAdminDashboard(f: DashboardFilters): Observable<any> {
    let params = new HttpParams().set('tz', String(-new Date().getTimezoneOffset()));
    Object.keys(f || {}).forEach(k => {
      const v = f[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params = params.set(k, String(v));
      }
    });
    return this.http
      .get<any>(`${this.apiUrl}/super-admin`, { params })
      .pipe(map(res => res?.data ?? res));
  }

  /** Dropdown options for the Edit Dashboard form. */
  getFilterOptions(): Observable<any> {
    return this.http
      .get<any>(`${this.apiUrl}/filter-options`)
      .pipe(map(res => res?.data ?? res));
  }
}