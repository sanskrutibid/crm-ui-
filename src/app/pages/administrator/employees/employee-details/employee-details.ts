import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmployeesService } from '../employees.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-employee-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-details.html',
  styleUrl: './employee-details.css',
})
export class EmployeeDetails implements OnInit {
  @Input() employeeId?: string;
  @Output() backToList = new EventEmitter<void>();
  @Output() editEmployee = new EventEmitter<any>();

  employee: any = null;

  // [NEW] Work location (On Job / Off Job) - ONLY the owner can change it
  workLocations = ['On Job', 'Off Job'];
  selectedWorkLocation = 'On Job';
  savingWorkLocation = false;

  constructor(
    private readonly employeesService: EmployeesService,
    private readonly authService: AuthService
  ) {}

  /** Purani values (Office / Work From Home) ko naye naam par dikhata hai. */
  displayWorkLocation(value?: string): string {
    const v = String(value || '').trim().toLowerCase();
    return v === 'off job' || v === 'work from home' ? 'Off Job' : 'On Job';
  }

  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  ngOnInit(): void {
    if (this.employeeId) {
      this.loadEmployeeDetails(this.employeeId);
    }
  }

  loadEmployeeDetails(id: string): void {
    this.employeesService.getEmployee(id).subscribe({
      next: (res: any) => {
        this.employee = res.data || res;
        this.selectedWorkLocation = this.displayWorkLocation(this.employee?.workLocation);
      },
      error: (err) => {
        console.error('Failed to load employee details:', err);
      }
    });
  }

  goBack(): void {
    this.backToList.emit();
  }

  onEdit(): void {
    if (this.employee) {
      this.editEmployee.emit({ id: this.employee.id || this.employee._id || this.employee.employeeId });
    }
  }

  // [NEW] Owner sets the employee work location (saved in backend, employee sees it read-only)
  saveWorkLocation(): void {
    if (!this.isOwner || !this.employee) return;
    const id = this.employee.id || this.employee._id || this.employee.employeeId;
    this.savingWorkLocation = true;
    this.employeesService.updateWorkLocation(id, this.selectedWorkLocation).subscribe({
      next: () => {
        this.savingWorkLocation = false;
        this.employee.workLocation = this.selectedWorkLocation;
        alert('Work location updated: ' + this.selectedWorkLocation);
      },
      error: (err) => {
        this.savingWorkLocation = false;
        alert('Failed to update work location: ' + (err.error?.message || err.message));
      }
    });
  }
}