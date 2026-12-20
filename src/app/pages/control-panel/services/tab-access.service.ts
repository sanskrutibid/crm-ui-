import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface AccessRole {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  perms: string[];
}

export interface EmployeeRow {
  employeeId: string;
  name: string;
  designation: string;
  status: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class TabAccessService {
  private http = inject(HttpClient);
  private rolesUrl = `${environment.apiUrl}/roles`;
  private usersUrl = `${environment.apiUrl}/users`;

  private unwrap = <T>(res: any): T => (res?.data ?? res) as T;

  listRoles(): Observable<AccessRole[]> {
    return this.http.get<any>(`${this.rolesUrl}/access/list`).pipe(map((r) => this.unwrap<any>(r)?.roles ?? []));
  }

  saveRole(name: string, perms: string[], description = ''): Observable<{ name: string; perms: string[] }> {
    return this.http
      .put<any>(`${this.rolesUrl}/access/${encodeURIComponent(name)}`, { perms, description })
      .pipe(map((r) => this.unwrap(r)));
  }

  renameRole(name: string, newName: string): Observable<{ name: string }> {
    return this.http
      .put<any>(`${this.rolesUrl}/access/${encodeURIComponent(name)}/rename`, { newName })
      .pipe(map((r) => this.unwrap(r)));
  }

  deleteRole(name: string): Observable<any> {
    return this.http.delete<any>(`${this.rolesUrl}/${encodeURIComponent(name)}`);
  }

  listEmployees(): Observable<EmployeeRow[]> {
    return this.http
      .get<any>(`${this.usersUrl}/permissions/list`)
      .pipe(map((r) => this.unwrap<any>(r)?.employees ?? []));
  }

  assignRole(employeeId: string, role: string): Observable<{ employeeId: string; role: string }> {
    return this.http
      .put<any>(`${this.usersUrl}/permissions/employee/${encodeURIComponent(employeeId)}/role`, { role })
      .pipe(map((r) => this.unwrap(r)));
  }
}