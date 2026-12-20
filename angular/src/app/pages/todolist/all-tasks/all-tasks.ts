import {
  Component,
  OnInit,
  HostListener,
  ElementRef
} from '@angular/core';

import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TasksService } from '../tasks.service';

@Component({
  selector: 'app-all-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './all-tasks.html',
  styleUrls: ['./all-tasks.css']
})
export class AllTasks implements OnInit {
  totalRecords = 0;
  searchQuery = '';

  tasks: any[] = [];
  filteredTasks: any[] = [];
  selectedTaskDetail: any = null;

  selectedSort = 'Create Date';
  selectedOrder = 'ASC';

  isSortDropdownOpen = false;
  isOrderDropdownOpen = false;

  completionPercentage = 0;
  openCount = 0;
  completedCount = 0;

  showAdvanceSearch = false;
  advStatus = '';
  advFromDate = '';
  advToDate = '';
  advAssignee = '';

  isLoading = false;

  constructor(
    private eRef: ElementRef,
    private tasksService: TasksService,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location
  ) {}

  ngOnInit(): void {
    // New tab me aaye hue filters URL se padho
    const p = this.route.snapshot.queryParamMap;

    this.searchQuery = p.get('search') || '';
    this.advStatus = p.get('status') || '';
    this.advAssignee = p.get('assignee') || '';
    this.advFromDate = p.get('from') || '';
    this.advToDate = p.get('to') || '';
    this.showAdvanceSearch = p.get('adv') === '1';

    this.loadTasks();
    this.loadTaskCounts();
  }

  loadTaskCounts(): void {
    this.tasksService.getTaskCounts().subscribe({
      next: (res: any) => {
        const payload = res?.data || res || {};

        this.totalRecords = Number(
          payload.all ?? payload.total ?? 0
        );

        this.openCount = Number(payload.open ?? 0);

        this.completedCount = Number(
          payload.closed ?? payload.completed ?? 0
        );

        this.completionPercentage = this.totalRecords > 0
          ? Math.round(
              (this.completedCount / this.totalRecords) * 100
            )
          : 0;
      },
      error: (err) => {
        console.error('Failed to load task counts:', err);
      }
    });
  }

  // Load tasks from backend with applied filters
  loadTasks(): void {
    const sortBy =
      this.selectedSort === 'Task Title'
        ? 'task'
        : 'createdAt';

    const sortOrder =
      this.selectedOrder.toLowerCase() as 'asc' | 'desc';

    this.isLoading = true;

    const query: any = {
      search: this.searchQuery.trim(),
      sortBy,
      sortOrder
    };

    // Status is filtered directly by backend
    if (this.advStatus) {
      query.status = this.advStatus;
    }

    this.tasksService.getTasks(query).subscribe({
      next: (res: any) => {
        const payload = res?.data || res || {};

        const rows = Array.isArray(payload)
          ? payload
          : (payload.tasks || payload.items || []);

        this.tasks = rows;

        this.totalRecords = Number(
          payload.total ?? payload.totalRecords ?? rows.length
        );

        // Apply employee-name and date filters locally
        this.applyAdvanceFilters();

        this.isLoading = false;

        console.log('Tasks loaded successfully:', this.tasks.length);
        console.log('Filtered tasks:', this.filteredTasks.length);
      },
      error: (err) => {
        console.error('Failed to load tasks:', err);
        this.isLoading = false;
      }
    });
  }

  // Enter key dabane par isi tab me search
  onSearch(): void {
    this.loadTasks();
  }

  // Advance panel ko isi tab me kholna / band karna
  onAdvanceSearch(): void {
    this.showAdvanceSearch = !this.showAdvanceSearch;
  }

  // ---------- NEW TAB LINKS ----------
  // Buttons asli <a target="_blank"> links hain, isliye hamesha clickable
  // aur browser popup block nahi karta.
  private buildUrl(params: { [key: string]: string }): string {
    const queryParams: { [key: string]: string } = {};

    Object.keys(params).forEach(key => {
      if (params[key]) {
        queryParams[key] = params[key];
      }
    });

    const tree = this.router.parseUrl(this.router.url.split('?')[0]);
    tree.queryParams = queryParams;

    return this.location.prepareExternalUrl(
      this.router.serializeUrl(tree)
    );
  }

  // Search button ka link
  get searchUrl(): string {
    return this.buildUrl({
      search: this.searchQuery.trim()
    });
  }

  // Advance Search button ka link
  get advanceUrl(): string {
    return this.buildUrl({
      search: this.searchQuery.trim(),
      status: this.advStatus,
      assignee: this.advAssignee.trim(),
      from: this.advFromDate,
      to: this.advToDate,
      adv: '1'
    });
  }

  // Apply Advance Search (isi tab me)
  applyAdvanceSearch(): void {
    if (
      this.advFromDate &&
      this.advToDate &&
      this.advFromDate > this.advToDate
    ) {
      alert('From Date cannot be later than To Date.');
      return;
    }

    console.log('Applying Advance Search:', {
      status: this.advStatus,
      assignee: this.advAssignee,
      fromDate: this.advFromDate,
      toDate: this.advToDate
    });

    // Important: Fetch filtered records from backend
    this.loadTasks();
  }

  // Apply remaining filters on returned tasks
  private applyAdvanceFilters(): void {
    const status = this.advStatus.trim().toLowerCase();
    const assignee = this.advAssignee.trim().toLowerCase();

    this.filteredTasks = this.tasks.filter((task: any) => {

      // Status filter
      if (
        status &&
        String(task?.status || '').trim().toLowerCase() !== status
      ) {
        return false;
      }

      // Assigned employee name filter
      if (assignee) {
        const assigneeNames = this.getAssigneeValues(task)
          .map(value => value.toLowerCase());

        if (!assigneeNames.some(name => name.includes(assignee))) {
          return false;
        }
      }

      // Scheduled date range filter
      if (this.advFromDate || this.advToDate) {
        const taskDate = this.toDateOnly(
          task?.scheduledDate ||
          task?.dueDate ||
          task?.scheduleDate
        );

        if (!taskDate) {
          return false;
        }

        if (
          this.advFromDate &&
          taskDate < this.advFromDate
        ) {
          return false;
        }

        if (
          this.advToDate &&
          taskDate > this.advToDate
        ) {
          return false;
        }
      }

      return true;
    });
  }

  // Reset all Advance Search filters
  resetAdvanceSearch(): void {
    this.advStatus = '';
    this.advAssignee = '';
    this.advFromDate = '';
    this.advToDate = '';

    // Reload original task list from backend
    this.loadTasks();
  }

  private toDateOnly(value: any): string {
    if (!value) return '';

    if (typeof value === 'string') {
      const match = value.match(/^(\d{4}-\d{2}-\d{2})/);

      if (match) {
        return match[1];
      }
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getAssigneeValues(task: any): string[] {
    const assigned = task?.assignedTo;

    if (!assigned) return [];

    const users = Array.isArray(assigned)
      ? assigned
      : [assigned];

    return users.map((user: any) => {
      if (typeof user === 'string') {
        return user;
      }

      return `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
    }).filter(Boolean);
  }

  getAssigneeName(task: any): string {
    const assigned = task?.assignedTo;

    if (!assigned) return '';

    const users = Array.isArray(assigned)
      ? assigned
      : [assigned];

    return users.map((user: any) => {
      if (typeof user === 'string') {
        return user;
      }

      return `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
    }).filter(Boolean).join(', ');
  }

  getAssigneeEmail(task: any): string {
    const assigned = Array.isArray(task?.assignedTo)
      ? task.assignedTo[0]
      : task?.assignedTo;

    return typeof assigned === 'object'
      ? (assigned?.email || '')
      : '';
  }

  isOpenStatus(status: any): boolean {
    return String(status || '').toLowerCase() === 'open';
  }

  getTaskId(task: any): string {
    return task?.id || task?._id || '';
  }

  trackByTask(index: number, task: any): string | number {
    return this.getTaskId(task) || index;
  }

  toggleTaskStatus(task: any, event: Event): void {
    event.stopPropagation();

    const taskId = this.getTaskId(task);

    if (!taskId) return;

    const newStatus = this.isOpenStatus(task.status)
      ? 'Closed'
      : 'Open';

    this.tasksService.updateTask(
      taskId,
      { status: newStatus }
    ).subscribe({
      next: () => {
        if (
          this.selectedTaskDetail &&
          this.getTaskId(this.selectedTaskDetail) === taskId
        ) {
          this.selectedTaskDetail = {
            ...this.selectedTaskDetail,
            status: newStatus
          };
        }

        this.loadTasks();
        this.loadTaskCounts();
      },
      error: (err) => {
        console.error('Failed to update task status:', err);
        alert(
          'Failed to update task status. Please check your login/session.'
        );
      }
    });
  }

  viewTaskDetail(task: any, event: Event): void {
    event.stopPropagation();

    const taskId = this.getTaskId(task);

    if (!taskId) return;

    this.tasksService.getTaskById(taskId).subscribe({
      next: (res: any) => {
        this.selectedTaskDetail = res?.data || res;
      },
      error: (err) => {
        console.error('Failed to fetch task details:', err);
        alert('Failed to fetch task details.');
      }
    });
  }

  clearSelection(): void {
    this.selectedTaskDetail = null;
  }

  closeTaskDetail(): void {
    this.clearSelection();
  }

  deleteTask(id: string): void {
    if (!id) return;

    if (!confirm('Are you sure you want to delete this task?')) {
      return;
    }

    this.tasksService.deleteTask(id).subscribe({
      next: () => {
        alert('Task deleted successfully.');

        this.selectedTaskDetail = null;

        this.loadTasks();
        this.loadTaskCounts();
      },
      error: (err) => {
        console.error('Failed to delete task:', err);
        alert('Failed to delete task.');
      }
    });
  }

  selectSort(value: string): void {
    this.selectedSort = value;
    this.loadTasks();
  }

  selectOrder(value: string): void {
    this.selectedOrder = value;
    this.loadTasks();
  }

  @HostListener('document:click', ['$event'])
  clickout(event: Event): void {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.isSortDropdownOpen = false;
      this.isOrderDropdownOpen = false;
    }
  }
}