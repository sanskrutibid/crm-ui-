import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface KpiValue { value: number; previous: number; suffix: string; change: number | null; }

export interface KpiEmployeeRow {
  id: string; name: string; department: string; status: 'Active' | 'Inactive';
  customers: number; followupsDone: number; followupsPending: number;
  productivity: number; attendance: number;
  present: number; leave: number; absent: number;
  leadsAssigned: number; leadsWon: number; leadsLost: number;
}

export interface KpiDashboardData {
  period: { from: string; to: string; prevFrom: string; prevTo: string };
  filters: { employee: string; department: string };
  kpis: {
    totalEmployees: number; activeEmployees: number; inactiveEmployees: number;
    newCustomers: KpiValue; totalFollowups: KpiValue; pendingFollowups: KpiValue;
    completedFollowups: KpiValue; productivity: KpiValue; attendance: KpiValue;
  };
  attendance: { present: number; leave: number; absent: number };
  series: { labels: string[]; newCustomers: number[]; followupsDone: number[]; cumulativeCustomers: number[] };
  perEmployee: KpiEmployeeRow[];
}

export interface KpiFilters {
  employees: { id: string; name: string; department: string; active: boolean }[];
  departments: string[];
}

export interface KpiQuery {
  range: 'today' | 'week' | 'month' | 'year' | 'custom';
  from?: string; to?: string; employee: string; department: string;
}

@Injectable({ providedIn: 'root' })
export class KpiDashboardService {
  private base = `${environment.apiUrl}/kpi-dashboard`;
  constructor(private http: HttpClient) {}

  getFilters(): Observable<KpiFilters> {
    return this.http.get<any>(`${this.base}/filters`).pipe(map(r => r.data ?? r));
  }

  getDashboard(q: KpiQuery): Observable<KpiDashboardData> {
    let p = new HttpParams().set('range', q.range).set('employee', q.employee).set('department', q.department);
    if (q.range === 'custom') {
      if (q.from) p = p.set('from', q.from);
      if (q.to) p = p.set('to', q.to);
    }
    return this.http.get<any>(this.base, { params: p }).pipe(map(r => r.data ?? r));
  }
}
