import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../auth/auth.service';
import { FREE_ROUTES, TAB_GROUPS } from './tab-access.config';

export interface MyAccess { isOwner: boolean; tabs: string[]; }
export interface EmployeeAccess {
  id: string; employeeId: string; name: string; status: string; tabs: string[];
}

const NONE: MyAccess = { isOwner: false, tabs: [] };

@Injectable({ providedIn: 'root' })
export class TabAccessService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.apiUrl}/tab-access`;

  readonly access = signal<MyAccess>(NONE);
  private token = '';
  private request?: Observable<MyAccess>;

  /** Har login (token) ke liye ek baar backend se access laata hai */
  load(): Observable<MyAccess> {
    const token = this.auth.token || '';
    if (!this.request || token !== this.token) {
      this.token = token;
      this.access.set(NONE);
      this.request = this.http.get<any>(`${this.url}/me`).pipe(
        map((res) => (res?.data ?? res) as MyAccess),
        catchError(() => {
          this.request = undefined; // agli baar dobara try hoga
          return of(NONE);
        }),
        tap((a) => this.access.set(a)),
        shareReplay(1),
      );
    }
    return this.request;
  }

  can(path: string): boolean {
    const clean = path.split(/[?#]/)[0];
    const match = (r: string) => clean === r || clean.startsWith(r + '/');
    const { isOwner, tabs } = this.access();

    if (isOwner || clean === '/' || FREE_ROUTES.some(match)) return true;

    return TAB_GROUPS.some((g) =>
      g.tabs.some((t) => tabs.includes(t.key) && t.routes.some(match)),
    );
  }

  canAny(paths: string[]): boolean {
    return paths.some((p) => this.can(p));
  }

  getEmployees(): Observable<EmployeeAccess[]> {
    return this.http
      .get<any>(`${this.url}/employees`)
      .pipe(map((res) => res?.data ?? res));
  }

  save(id: string, tabs: string[]): Observable<unknown> {
    return this.http.put(`${this.url}/employees/${id}`, { tabs });
  }
}
