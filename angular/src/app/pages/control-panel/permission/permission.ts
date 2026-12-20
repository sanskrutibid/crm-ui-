// [REPLACE] pages/control-panel/permissions/permissions.ts
// ADMIN ACCESS MANAGEMENT (sirf OWNER). Pehle employee-wise tha, ab ROLE-wise:
//   1) Roles banao  2) Role ko tabs/features/actions do  3) Employee ko role assign karo
import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../auth/auth.service';
import { AccessRole, EmployeeRow, TabAccessService } from '../services/tab-access.service';
import {
  ACCESS_TREE,
  ALL_ACCESS_IDS,
  ALL_LEAVES,
  AccessGroup,
  AccessHeading,
  AccessLeaf
} from '../models/access-tree';

type Node = AccessHeading | AccessGroup | AccessLeaf;
type NodeState = 'none' | 'partial' | 'full';
type Tab = 'perms' | 'preview' | 'emps';

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './permissions.html',
  styleUrl: './permissions.css'
})
export class Permissions implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private api = inject(TabAccessService);

  readonly tree = ACCESS_TREE;
  readonly totalIds = ALL_ACCESS_IDS.length;

  roles: AccessRole[] = [];
  employees: EmployeeRow[] = [];
  loading = true;
  loadError = '';
  saving = false;

  roleName: string | null = null; // selected role
  saved = new Set<string>();
  draft = new Set<string>();
  open = new Set<string>(ACCESS_TREE.map((h) => h.id));

  tab: Tab = 'perms';
  query = '';
  empQuery = '';
  onlyThisRole = false;

  // dialogs
  unsavedOpen = false;
  private pendingRole: string | null = null;
  roleDlg: { open: boolean; mode: 'add' | 'edit'; name: string; desc: string; err: string } = {
    open: false, mode: 'add', name: '', desc: '', err: ''
  };
  delDlgOpen = false;

  toastMsg = '';
  toastKind: 'ok' | 'error' = 'ok';
  toastVisible = false;
  private toastTimer: any = null;

  // ================= INIT =================

  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  ngOnInit(): void {
    if (!this.isOwner) {
      this.loading = false;
      return;
    }
    this.reload();
  }

  ngOnDestroy(): void {
    clearTimeout(this.toastTimer);
  }

  private reload(selectName?: string): void {
    this.loading = true;
    this.api.listRoles().subscribe({
      next: (roles) => {
        this.roles = roles;
        this.loading = false;
        const pick = selectName || this.roleName || roles[0]?.name || null;
        if (pick) this.choose(pick);
      },
      error: (err) => {
        this.loading = false;
        this.loadError = err?.error?.message || 'Could not load roles.';
      }
    });
    this.api.listEmployees().subscribe({
      next: (emps) => (this.employees = emps),
      error: () => {}
    });
  }

  // ================= DERIVED =================

  get role(): AccessRole | null {
    return this.roles.find((r) => r.name === this.roleName) || null;
  }

  get changedCount(): number {
    return ALL_ACCESS_IDS.filter((id) => this.saved.has(id) !== this.draft.has(id)).length;
  }
  get dirty(): boolean {
    return this.changedCount > 0;
  }

  employeesOf(roleName: string): EmployeeRow[] {
    return this.employees.filter((e) => e.role === roleName);
  }

  get filteredEmployees(): EmployeeRow[] {
    const q = this.empQuery.trim().toLowerCase();
    return this.employees.filter(
      (e) =>
        (!this.onlyThisRole || e.role === this.roleName) &&
        (!q || e.name.toLowerCase().includes(q) || e.employeeId.toLowerCase().includes(q))
    );
  }

  get summary() {
    const leaves = ALL_LEAVES.filter((l) => this.draft.has(l.id)).length;
    const actions = ALL_LEAVES.reduce(
      (n, l) => n + l.acts.filter((a) => this.draft.has(`${l.id}#${a}`)).length,
      0
    );
    const headings = this.tree.filter((h) => this.leavesOf(h).some((l) => this.draft.has(l.id))).length;
    const granted = leaves + actions;
    return {
      headings,
      leaves,
      actions,
      pct: Math.round((granted / this.totalIds) * 100)
    };
  }

  // ---- tree helpers ----
  isLeaf(n: Node): n is AccessLeaf {
    return 'acts' in n;
  }
  isHeading(n: Node): n is AccessHeading {
    return 'groups' in n;
  }
  leavesOf(n: Node): AccessLeaf[] {
    if (this.isLeaf(n)) return [n];
    if (this.isHeading(n)) return n.groups.flatMap((g) => g.leaves);
    return n.leaves;
  }
  idsOf(n: Node): string[] {
    return this.leavesOf(n).flatMap((l) => [l.id, ...l.acts.map((a) => `${l.id}#${a}`)]);
  }
  state(n: Node): NodeState {
    const ids = this.idsOf(n);
    const c = ids.filter((i) => this.draft.has(i)).length;
    return c === 0 ? 'none' : c === ids.length ? 'full' : 'partial';
  }
  count(n: Node): string {
    const l = this.leavesOf(n);
    return `${l.filter((x) => this.draft.has(x.id)).length}/${l.length}`;
  }

  // ---- search ----
  private match(text: string): boolean {
    return text.toLowerCase().includes(this.query.trim().toLowerCase());
  }
  headingVisible(h: AccessHeading): boolean {
    return !this.query.trim() || this.match(h.name) || h.groups.some((g) => this.groupVisible(h, g));
  }
  groupVisible(h: AccessHeading, g: AccessGroup): boolean {
    return !this.query.trim() || this.match(h.name) || this.match(g.name) || g.leaves.some((l) => this.match(l.name));
  }
  leafVisible(h: AccessHeading, g: AccessGroup, l: AccessLeaf): boolean {
    return !this.query.trim() || this.match(h.name) || this.match(g.name) || this.match(l.name);
  }
  get anyVisible(): boolean {
    return this.tree.some((h) => this.headingVisible(h));
  }
  isOpen(h: AccessHeading): boolean {
    return this.query.trim() ? true : this.open.has(h.id);
  }

  // ================= CHECKBOXES =================

  toggleNode(n: Node, on: boolean): void {
    const next = new Set(this.draft);
    this.idsOf(n).forEach((i) => (on ? next.add(i) : next.delete(i)));
    this.draft = next;
  }
  toggleLeaf(l: AccessLeaf, on: boolean): void {
    const next = new Set(this.draft);
    if (on) next.add(l.id);
    else this.idsOf(l).forEach((i) => next.delete(i));
    this.draft = next;
  }
  toggleAction(l: AccessLeaf, act: string, on: boolean): void {
    if (!this.draft.has(l.id)) return;
    const next = new Set(this.draft);
    on ? next.add(`${l.id}#${act}`) : next.delete(`${l.id}#${act}`);
    this.draft = next;
  }
  selectAll(): void { this.draft = new Set(ALL_ACCESS_IDS); }
  clearAll(): void { this.draft = new Set(); }
  toggleOpen(h: AccessHeading): void {
    this.open.has(h.id) ? this.open.delete(h.id) : this.open.add(h.id);
  }
  expandAll(): void { this.open = new Set(this.tree.map((h) => h.id)); }
  collapseAll(): void { this.open = new Set(); }
  has(id: string): boolean { return this.draft.has(id); }

  // ================= ROLE SWITCH / SAVE =================

  choose(name: string): void {
    const r = this.roles.find((x) => x.name === name);
    if (!r) return;
    this.roleName = name;
    this.saved = new Set(r.perms);
    this.draft = new Set(r.perms);
  }

  requestSwitch(name: string): void {
    if (name === this.roleName) return;
    if (this.role && this.dirty) {
      this.pendingRole = name;
      this.unsavedOpen = true;
      return;
    }
    this.choose(name);
  }

  save(after?: () => void): void {
    const r = this.role;
    if (!r || !this.dirty || this.saving) return;
    this.saving = true;
    const perms = ALL_ACCESS_IDS.filter((id) => this.draft.has(id));

    this.api.saveRole(r.name, perms, r.description).subscribe({
      next: (res) => {
        const access = res?.perms ?? perms;
        r.perms = access;
        this.saved = new Set(access);
        this.draft = new Set(access);
        this.saving = false;
        this.showToast(`Access saved for role "${r.name}"`);
        after?.();
      },
      error: (err) => {
        this.saving = false;
        this.showToast(err?.error?.message || 'Could not save access.', 'error');
      }
    });
  }

  reset(): void {
    this.draft = new Set(this.saved);
    this.showToast('Restored last saved access');
  }
  cancel(): void {
    this.draft = new Set(this.saved);
  }

  stay(): void { this.unsavedOpen = false; this.pendingRole = null; }
  discard(): void {
    const n = this.pendingRole;
    this.stay();
    if (n) this.choose(n);
  }
  saveAndSwitch(): void {
    const n = this.pendingRole;
    this.save(() => {
      this.stay();
      if (n) this.choose(n);
    });
  }

  // ================= ROLE CRUD =================

  openAddRole(): void {
    this.roleDlg = { open: true, mode: 'add', name: '', desc: '', err: '' };
  }
  openEditRole(): void {
    const r = this.role;
    if (!r) return;
    this.roleDlg = { open: true, mode: 'edit', name: r.name, desc: r.description || '', err: '' };
  }

  submitRole(): void {
    const d = this.roleDlg;
    const name = d.name.trim().replace(/\s+/g, ' ');
    if (!name) { d.err = 'Role name is required.'; return; }
    const clash = this.roles.some((r) => r.name.toLowerCase() === name.toLowerCase() && r.name !== (d.mode === 'edit' ? this.roleName : ''));
    if (clash) { d.err = 'A role with this name already exists.'; return; }

    if (d.mode === 'add') {
      this.api.saveRole(name, [], d.desc).subscribe({
        next: () => { this.roleDlg.open = false; this.showToast(`Role "${name}" created`); this.reload(name); },
        error: (e) => (d.err = e?.error?.message || 'Could not create role.')
      });
      return;
    }

    const old = this.roleName!;
    const finish = () => {
      this.api.saveRole(name, this.role?.perms ?? [], d.desc).subscribe({
        next: () => { this.roleDlg.open = false; this.showToast('Role updated'); this.reload(name); },
        error: (e) => (d.err = e?.error?.message || 'Could not update role.')
      });
    };
    if (name !== old) {
      this.api.renameRole(old, name).subscribe({ next: finish, error: (e) => (d.err = e?.error?.message || 'Could not rename role.') });
    } else {
      finish();
    }
  }

  get canDelete(): boolean {
    const r = this.role;
    return !!r && !r.isSystem && this.employeesOf(r.name).length === 0;
  }

  deleteRole(): void {
    const r = this.role;
    if (!r || !this.canDelete) return;
    this.api.deleteRole(r.name).subscribe({
      next: () => { this.delDlgOpen = false; this.roleName = null; this.showToast(`Role "${r.name}" deleted`); this.reload(); },
      error: (e) => this.showToast(e?.error?.message || 'Could not delete role.', 'error')
    });
  }

  // ================= EMPLOYEES =================

  assign(emp: EmployeeRow, role: string): void {
    if (!role || role === emp.role) return;
    this.api.assignRole(emp.employeeId, role).subscribe({
      next: (res) => {
        emp.role = res?.role ?? role;
        this.showToast(`${emp.name} (${emp.employeeId}) is now "${emp.role}"`);
      },
      error: (e) => this.showToast(e?.error?.message || 'Could not assign role.', 'error')
    });
  }

  // ================= PREVIEW =================

  previewOn(l: AccessLeaf): boolean { return this.draft.has(l.id); }
  previewActs(l: AccessLeaf): string[] { return l.acts.filter((a) => this.draft.has(`${l.id}#${a}`)); }

  // ================= TOAST / KEYS =================

  showToast(msg: string, kind: 'ok' | 'error' = 'ok'): void {
    this.toastMsg = msg;
    this.toastKind = kind;
    this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 3200);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      if (this.unsavedOpen) this.stay();
      else if (this.roleDlg.open) this.roleDlg.open = false;
      else if (this.delDlgOpen) this.delDlgOpen = false;
    }
  }
}
