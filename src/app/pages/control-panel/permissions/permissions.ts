import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../auth/auth.service';
import { EmployeeAccess, TabAccessService } from '../services/tab-access.service';
import {
  ALL_PERMISSION_IDS,
  PERMISSION_MODULES,
  PermissionModule
} from '../models/permission-modules';

type ModuleState = 'none' | 'partial' | 'full';

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './permissions.html',
  styleUrl: './permissions.css'
})
export class Permissions implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private tabAccessService = inject(TabAccessService);

  @ViewChild('searchBox') searchBox?: ElementRef<HTMLInputElement>;
  @ViewChild('empSearchBox') empSearchBox?: ElementRef<HTMLInputElement>;

  readonly modules: PermissionModule[] = PERMISSION_MODULES;
  readonly allIds = ALL_PERMISSION_IDS;
  readonly chipText: Record<ModuleState, string> = {
    none: 'No access',
    partial: 'Partial',
    full: 'Full access'
  };

  employees: EmployeeAccess[] = [];
  loading = true;
  loadError = '';
  saving = false;

  empId: string | null = null;
  saved = new Set<string>();
  draft = new Set<string>();
  open = new Set<string>(PERMISSION_MODULES.map((m) => m.id));

  query = '';
  empQuery = '';
  popup: 'emp' | 'bell' | null = null;

  log: { at: number; text: string }[] = [];
  unread = 0;

  dlgOpen = false;
  pendingSwitch: string | null = null;

  toastMsg = '';
  toastKind: 'ok' | 'error' = 'ok';
  toastVisible = false;
  private toastTimer: any = null;

  // ================= INIT =================

  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  get ownerName(): string {
    const u = this.authService.currentUserValue;
    return u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : '';
  }

  get ownerInitials(): string {
    return this.initials(this.ownerName || 'Owner');
  }

  ngOnInit(): void {
    if (!this.isOwner) {
      this.loading = false;
      return;
    }

    this.tabAccessService.list().subscribe({
      next: (list) => {
        this.employees = list;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.loadError = err?.error?.message || 'Could not load employees.';
      }
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.toastTimer);
  }

  // ================= DERIVED =================

  get emp(): EmployeeAccess | null {
    return this.employees.find((e) => e.employeeId === this.empId) || null;
  }

  get filteredEmployees(): EmployeeAccess[] {
    const q = this.empQuery.trim().toLowerCase();
    return this.employees.filter(
      (e) => !q || e.name.toLowerCase().includes(q) || e.employeeId.toLowerCase().includes(q)
    );
  }

  get pendingName(): string {
    return (
      this.employees.find((e) => e.employeeId === this.pendingSwitch)?.name || 'the next employee'
    );
  }

  get changedCount(): number {
    return this.allIds.filter((id) => this.saved.has(id) !== this.draft.has(id)).length;
  }

  get dirty(): boolean {
    return this.changedCount > 0;
  }

  moduleCount(m: PermissionModule): number {
    return m.subs.filter((s) => this.draft.has(s.id)).length;
  }

  moduleState(m: PermissionModule): ModuleState {
    const n = this.moduleCount(m);
    return n === 0 ? 'none' : n === m.subs.length ? 'full' : 'partial';
  }

  get summary() {
    const modulesEnabled = this.modules.filter((m) => this.moduleCount(m) > 0).length;
    const fullModules = this.modules.filter((m) => this.moduleState(m) === 'full').length;
    const subsEnabled = this.allIds.filter((id) => this.draft.has(id)).length;
    const totalPermissions = this.modules.length + this.allIds.length;
    const granted = fullModules + subsEnabled;
    return {
      totalModules: this.modules.length,
      totalSubs: this.allIds.length,
      modulesEnabled,
      subsEnabled,
      granted,
      restricted: totalPermissions - granted,
      pct: Math.round((granted / totalPermissions) * 100)
    };
  }

  // ---- search filter ----
  moduleVisible(m: PermissionModule): boolean {
    const q = this.query.trim().toLowerCase();
    if (!q || m.name.toLowerCase().includes(q)) return true;
    return m.subs.some((s) => s.name.toLowerCase().includes(q));
  }

  subVisible(m: PermissionModule, subName: string): boolean {
    const q = this.query.trim().toLowerCase();
    if (!q || m.name.toLowerCase().includes(q)) return true;
    return subName.toLowerCase().includes(q);
  }

  get visibleModuleCount(): number {
    return this.modules.filter((m) => this.moduleVisible(m)).length;
  }

  isOpen(m: PermissionModule): boolean {
    return this.query.trim() ? true : this.open.has(m.id);
  }

  employeeCount(e: EmployeeAccess): number {
    return e.tabAccess.length;
  }

  initials(name: string): string {
    return (name || '–').slice(0, 2).toUpperCase();
  }

  // ================= CHECKBOXES =================

  toggleModule(m: PermissionModule, checked: boolean): void {
    const next = new Set(this.draft);
    m.subs.forEach((s) => (checked ? next.add(s.id) : next.delete(s.id)));
    this.draft = next;
  }

  toggleSub(id: string, checked: boolean): void {
    const next = new Set(this.draft);
    checked ? next.add(id) : next.delete(id);
    this.draft = next;
  }

  selectAll(): void {
    this.draft = new Set(this.allIds);
  }

  clearAll(): void {
    this.draft = new Set();
  }

  toggleOpen(m: PermissionModule): void {
    this.open.has(m.id) ? this.open.delete(m.id) : this.open.add(m.id);
  }

  toggleAllOpen(): void {
    this.open =
      this.open.size === this.modules.length ? new Set() : new Set(this.modules.map((m) => m.id));
  }

  jumpTo(m: PermissionModule, ev: Event): void {
    ev.preventDefault();
    if (!this.emp) {
      this.openPopup('emp');
      return;
    }
    this.query = '';
    this.open.add(m.id);
    setTimeout(() => {
      document.getElementById('mod-' + m.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  // ================= EMPLOYEE SWITCH / SAVE =================

  choose(id: string): void {
    const e = this.employees.find((x) => x.employeeId === id);
    if (!e) return;
    this.empId = id;
    this.saved = new Set(e.tabAccess);
    this.draft = new Set(e.tabAccess);
    this.popup = null;
  }

  requestSwitch(id: string): void {
    if (id === this.empId) {
      this.popup = null;
      return;
    }
    if (this.emp && this.dirty) {
      this.pendingSwitch = id;
      this.dlgOpen = true;
      this.popup = null;
      return;
    }
    this.choose(id);
  }

  /** Backend ko save bhejta hai. Success par true. */
  save(after?: () => void): void {
    const e = this.emp;
    if (!e || !this.dirty || this.saving) return;

    this.saving = true;
    const ids = this.allIds.filter((id) => this.draft.has(id));

    this.tabAccessService.save(e.employeeId, ids).subscribe({
      next: (res) => {
        const access = res?.tabAccess ?? ids;
        e.tabAccess = access;
        this.saved = new Set(access);
        this.draft = new Set(access);
        this.saving = false;

        this.unread++;
        this.log.unshift({
          at: Date.now(),
          text: `Permissions updated for ${e.name} · ${access.length} of ${this.allIds.length} sub-modules on`
        });
        this.log = this.log.slice(0, 20);

        this.showToast(`Permissions saved for ${e.name}`);
        after?.();
      },
      error: (err) => {
        this.saving = false;
        this.showToast(err?.error?.message || 'Could not save permissions.', 'error');
      }
    });
  }

  reset(): void {
    this.draft = new Set(this.saved);
    this.showToast('Restored last saved permissions');
  }

  cancel(): void {
    const had = this.dirty;
    this.draft = new Set(this.saved);
    this.empId = null;
    if (had) this.showToast('Unsaved changes discarded');
  }

  // ---- unsaved changes dialog ----
  dlgStay(): void {
    this.dlgOpen = false;
    this.pendingSwitch = null;
  }

  dlgDiscard(): void {
    const id = this.pendingSwitch;
    this.dlgStay();
    if (id) this.choose(id);
  }

  dlgSave(): void {
    const id = this.pendingSwitch;
    this.save(() => {
      this.dlgStay();
      if (id) this.choose(id);
    });
  }

  // ================= POPOVERS / TOAST / KEYS =================

  openPopup(name: 'emp' | 'bell'): void {
    if (this.popup === name) {
      this.popup = null;
      return;
    }
    this.popup = name;
    if (name === 'emp') {
      this.empQuery = '';
      setTimeout(() => this.empSearchBox?.nativeElement.focus(), 0);
    } else {
      this.unread = 0;
    }
  }

  showToast(msg: string, kind: 'ok' | 'error' = 'ok'): void {
    this.toastMsg = msg;
    this.toastKind = kind;
    this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 3200);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: Event): void {
    const t = ev.target as HTMLElement;
    if (!t.closest('.pop-anchor') && !t.closest('#chooseBtn')) this.popup = null;
  }

  @HostListener('document:keydown', ['$event'])
  onKey(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      if (this.dlgOpen) this.dlgStay();
      else this.popup = null;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      this.searchBox?.nativeElement.focus();
    }
  }
}
