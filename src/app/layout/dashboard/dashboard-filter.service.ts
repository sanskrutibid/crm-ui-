import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface DashboardFilters {
  preset?: string;
  from?: string;
  to?: string;
  employee?: string;
  source?: string;
  status?: string;
  project?: string;
  propertyType?: string;
  stage?: string;
  [key: string]: any;
}

export const DEFAULT_DASHBOARD_FILTERS: DashboardFilters = { preset: 'year' };

@Injectable({ providedIn: 'root' })
export class DashboardFilterService {
  private filtersSubject = new BehaviorSubject<DashboardFilters>({ ...DEFAULT_DASHBOARD_FILTERS });
  private editorSubject = new BehaviorSubject<boolean>(false);

  filters$ = this.filtersSubject.asObservable();
  editorOpen$ = this.editorSubject.asObservable();

  get value(): DashboardFilters {
    return this.filtersSubject.value;
  }

  apply(filters: DashboardFilters): void {
    const clean: DashboardFilters = {};
    Object.keys(filters || {}).forEach(k => {
      const v = filters[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') clean[k] = v;
    });
    if (!clean.preset) clean.preset = 'year';
    this.filtersSubject.next(clean);
  }

  reset(): void {
    this.filtersSubject.next({ ...DEFAULT_DASHBOARD_FILTERS });
  }

  openEditor(): void {
    this.editorSubject.next(true);
  }

  closeEditor(): void {
    this.editorSubject.next(false);
  }
}