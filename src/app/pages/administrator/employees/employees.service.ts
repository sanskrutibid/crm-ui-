import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EmployeesService {
  private apiUrl = `${environment.apiUrl}/employees`;

  private employeesSubject = new BehaviorSubject<any[]>(this.getStoredEmployees());
  public employees$ = this.employeesSubject.asObservable();

  constructor(private http: HttpClient) {}

  public getStoredEmployees(): any[] {
    try {
      const parsed = JSON.parse(localStorage.getItem('crm_employees') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveStoredEmployees(employees: any[]): void {
    localStorage.setItem('crm_employees', JSON.stringify(employees));
    this.employeesSubject.next(employees);
  }

  getEmployees(): Observable<any> {
    return this.http.get<any>(this.apiUrl).pipe(
      map((res: any) => (Array.isArray(res) ? res : res?.data || [])),
      tap((list: any[]) => this.saveStoredEmployees(list))
    );
  }

  getNextEmployeeId(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/next-id`);
  }

  getEmployee(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map((res: any) => res?.data || res)
    );
  }

  createEmployee(employeeData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, employeeData);
  }

  updateEmployee(id: string, employeeData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, employeeData);
  }

  updateEmployeeStatus(id: string, status: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/status`, { status });
  }

  deleteEmployee(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  // ============================================================
  // [NEW] WORK LOCATION  (On Job / Off Job)
  // Only the OWNER can call updateWorkLocation (backend OwnerGuard).
  // An employee can only READ his own value via getMyWorkLocation.
  // ============================================================
  updateWorkLocation(id: string, workLocation: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/work-location`, { workLocation });
  }

  getMyWorkLocation(): Observable<{ employeeId: string; workLocation: string }> {
    return this.http.get<any>(`${this.apiUrl}/me/work-location`).pipe(
      map((res: any) => res?.data || res)
    );
  }
}