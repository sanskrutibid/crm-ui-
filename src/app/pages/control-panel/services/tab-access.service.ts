import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface EmployeeAccess {
  employeeId: string;
  name: string;
  role: string;
  status: string;
  tabAccess: string[]; // e.g. ['data.leads', 'office.reports']
}

/** Owner ki Permission screen ke liye backend calls. */
@Injectable({
  providedIn: 'root'
})
export class TabAccessService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  /** Saare employees (employee ID ke saath) aur unka access */
  list(): Observable<EmployeeAccess[]> {
    return this.http
      .get<any>(`${this.apiUrl}/permissions/list`)
      .pipe(map((res) => (res?.data ?? res)?.employees ?? []));
  }

  /** Ek employee ke liye access save karna */
  save(employeeId: string, ids: string[]): Observable<{ employeeId: string; tabAccess: string[] }> {
    return this.http
      .put<any>(`${this.apiUrl}/permissions/employee/${encodeURIComponent(employeeId)}`, { tabs: ids })
      .pipe(map((res) => res?.data ?? res));
  }
}
