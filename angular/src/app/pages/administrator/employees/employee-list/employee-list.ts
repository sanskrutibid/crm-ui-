import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { AuthService } from '../../../auth/auth.service';
import { EmployeesService } from '../employees.service';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  @Output() viewEmployee = new EventEmitter<any>();
  @Output() editEmployee = new EventEmitter<any>();
  @Output() addEmployee = new EventEmitter<void>();

  employees: any[] = [];

  constructor(
    private readonly employeesService: EmployeesService,
    private readonly authService: AuthService
  ) {}

  /** Delete button sirf owner ko dikhta hai. */
  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.employeesService.getEmployees().subscribe({
      next: (res: any) => {
        const payload = Array.isArray(res) ? res : (res?.data || []);

        this.employees = payload.map((emp: any) => {
          const fullName =
            `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
            emp.officialEmail ||
            'Unnamed Employee';

          return {
            id: emp.id || emp._id,
            employeeId: emp.employeeId || emp.id || emp._id,
            name: fullName,
            department: emp.department || 'General',
            designation: emp.designation || 'Employee',
            mobile: emp.mobile || '—',
            email: emp.officialEmail || emp.personalEmail || '—',
            status: emp.status || 'Active'
          };
        });
      },
      error: (err: any) => {
        console.error('Failed to load employees:', err);
        alert('Failed to load employees: ' + (err.error?.message || err.message));
      }
    });
  }

  toggleStatus(emp: any): void {
    const originalStatus = emp.status;
    const newStatus = originalStatus === 'Active' ? 'Inactive' : 'Active';
    emp.status = newStatus;

    this.employeesService.updateEmployeeStatus(emp.id, newStatus).subscribe({
      error: (err: any) => {
        emp.status = originalStatus;
        console.error('Failed to update employee status:', err);
        alert('Failed to update employee status: ' + (err.error?.message || err.message));
      }
    });
  }

  viewProfile(emp: any): void {
    this.viewEmployee.emit(emp);
  }

  editProfile(emp: any): void {
    this.editEmployee.emit(emp);
  }

  deleteProfile(emp: any): void {
    if (!this.isOwner) return;

    if (confirm(`Are you sure you want to delete employee ${emp.name}?`)) {
      this.employeesService.deleteEmployee(emp.id).subscribe({
        next: () => {
          alert('Employee deleted successfully');
          this.loadEmployees();
        },
        error: (err: any) => {
          console.error('Failed to delete employee:', err);
          alert('Failed to delete employee: ' + (err.error?.message || err.message));
        }
      });
    }
  }

  onAddEmployee(): void {
    this.addEmployee.emit();
  }
}