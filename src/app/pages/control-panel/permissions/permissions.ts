// [REPLACE] pages/control-panel/permissions/permissions.ts
// ADMIN ACCESS MANAGEMENT (sirf OWNER) - UI aapke HTML jaisa, data backend se.
import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { forkJoin, of } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { AccessRole, EmployeeRow, TabAccessService } from '../services/tab-access.service';
import { ACCESS_TREE, ALL_LEAVES, AccessGroup, AccessHeading, AccessLeaf } from '../models/access-tree';

type Tab = 'perms' | 'preview' | 'emps';
type NodeState = 'none' | 'partial' | 'full';

const ICON_PATHS: Record<string, string> = {
  listcheck: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  messages: '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  dash: '<path d="M5 12h14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  undo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
};
const HEADING_ICON: Record<string, string> = {
  todo: 'listcheck', geo: 'pin', data: 'database', marketing: 'megaphone', office: 'briefcase',
  reports: 'chart', comm: 'messages', control: 'sliders', admin: 'shield'
};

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
  private sanitizer = inject(DomSanitizer);

  readonly tree = ACCESS_TREE;
  readonly totalLeaves = ALL_LEAVES.length;
  readonly totalHeadings = ACCESS_TREE.length;

  roles: AccessRole[] = [];
  employees: EmployeeRow[] = [];
  loading = true;
  loadError = '';
  saving = false;

  roleName: string | null = null;
  saved = new Set<string>();   // sirf feature (leaf) ids
  draft = new Set<string>();
  open = new Set<string>(ACCESS_TREE.map((h) => h.id));

  tab: Tab = 'perms';
  query = '';

  // preview
  pv: string | null = null;
  pvDenied = false;
  pvUrl = ALL_LEAVES[0]?.id || '';

  // recent changes (bell)
  log: { msg: string; time: number }[] = [];
  unread = 0;
  bellOpen = false;

  // dialogs
  unsavedOpen = false;
  private after: (() => void) | null = null;
  unsavedText = '';
  roleDlg = { open: false, mode: 'add' as 'add' | 'edit', name: '', desc: '', err: '' };
  delDlg = { open: false, target: '' };

  toastMsg = '';
  toastKind: 'ok' | 'error' = 'ok';
  toastVisible = false;
  private toastTimer: any = null;

  private iconCache = new Map<string, SafeHtml>();
  private leafMeta = new Map<string, { h: AccessHeading; g: AccessGroup; l: AccessLeaf }>();

  constructor() {
    for (const h of ACCESS_TREE) for (const g of h.groups) for (const l of g.leaves) this.leafMeta.set(l.id, { h, g, l });
  }

  // ================= HELPERS =================

  /** SVG icon (aapke HTML jaise) */
  ic(name: string, cls = ''): SafeHtml {
    const key = name + '|' + cls;
    let v = this.iconCache.get(key);
    if (!v) {
      v = this.sanitizer.bypassSecurityTrustHtml(
        `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`
      );
      this.iconCache.set(key, v);
    }
    return v;
  }
  hIcon(h: AccessHeading): string { return HEADING_ICON[h.id] || 'sliders'; }
  initials(n: string): string { return (n || '–').slice(0, 2).toUpperCase(); }
  plural(n: number, w: string): string { return `${n} ${w}${n === 1 ? '' : 's'}`; }
  route(id: string): string { return '/' + id.replace(/\./g, '/'); }
  trail(id: string): string {
    const m = this.leafMeta.get(id);
    if (!m) return '';
    const parts = [m.h.name];
    if (m.g.name !== m.h.name) parts.push(m.g.name);
    parts.push(m.l.name);
    return parts.join(' › ');
  }
  get userInitials(): string {
    const u: any = this.authService.currentUserValue;
    return this.initials(`${u?.firstName || ''}${u?.lastName || ''}` || 'OW');
  }
  get userTitle(): string {
    const u: any = this.authService.currentUserValue;
    return `${u?.firstName || ''} ${u?.lastName || ''}, Owner`.trim();
  }

  private normalize(perms: string[]): Set<string> {
    const s = new Set<string>();
    for (const l of ALL_LEAVES) if (perms.includes(l.id)) s.add(l.id);
    return s;
  }
  /** Feature ON ho to uske saare actions bhi jate hain (UI mein actions alag nahi). */
  private toPerms(): string[] {
    return ALL_LEAVES.filter((l) => this.draft.has(l.id)).flatMap((l) => [l.id, ...l.acts.map((a) => `${l.id}#${a}`)]);
  }

  // ================= INIT =================

  get isOwner(): boolean { return !!this.authService.currentUserValue?.isOwner; }

  ngOnInit(): void {
    if (!this.isOwner) { this.loading = false; return; }
    this.reload();
  }
  ngOnDestroy(): void { clearTimeout(this.toastTimer); }

  private reload(selectName?: string): void {
    this.loading = true;
    this.api.listRoles().subscribe({
      next: (roles) => {
        this.roles = roles;
        this.loading = false;
        const pick = selectName || this.roleName || roles[0]?.name || null;
        if (pick) this.choose(pick); else this.roleName = null;
      },
      error: (err) => { this.loading = false; this.loadError = err?.error?.message || 'Could not load roles.'; }
    });
    this.api.listEmployees().subscribe({ next: (e) => (this.employees = e), error: () => {} });
  }

  // ================= DERIVED =================

  get role(): AccessRole | null { return this.roles.find((r) => r.name === this.roleName) || null; }
  employeesOf(name: string): EmployeeRow[] { return this.employees.filter((e) => e.role === name); }
  grantedOf(r: AccessRole): number { return ALL_LEAVES.filter((l) => r.perms.includes(l.id)).length; }

  get changedCount(): number { return ALL_LEAVES.filter((l) => this.saved.has(l.id) !== this.draft.has(l.id)).length; }
  get dirty(): boolean { return !!this.role && this.changedCount > 0; }

  get summary() {
    const leaves = ALL_LEAVES.filter((l) => this.draft.has(l.id)).length;
    const headings = this.tree.filter((h) => this.leavesOfH(h).some((l) => this.draft.has(l.id))).length;
    return { leaves, headings, pct: Math.round((leaves / this.totalLeaves) * 100) };
  }

  leavesOfH(h: AccessHeading): AccessLeaf[] { return h.groups.flatMap((g) => g.leaves); }
  stateH(h: AccessHeading): NodeState { return this.stateOf(this.leavesOfH(h)); }
  stateG(g: AccessGroup): NodeState { return this.stateOf(g.leaves); }
  private stateOf(ls: AccessLeaf[]): NodeState {
    const c = ls.filter((l) => this.draft.has(l.id)).length;
    return c === 0 ? 'none' : c === ls.length ? 'full' : 'partial';
  }
  cntH(h: AccessHeading): string { const l = this.leavesOfH(h); return `${l.filter((x) => this.draft.has(x.id)).length}/${l.length}`; }
  cntG(g: AccessGroup): string { return `${g.leaves.filter((x) => this.draft.has(x.id)).length}/${g.leaves.length}`; }
  on(l: AccessLeaf): boolean { return this.draft.has(l.id); }

  // ---- search (top bar) ----
  private m(t: string): boolean { return t.toLowerCase().includes(this.query.trim().toLowerCase()); }
  private get q(): boolean { return !!this.query.trim(); }
  headingVisible(h: AccessHeading): boolean { return !this.q || this.m(h.name) || h.groups.some((g) => this.groupVisible(h, g)); }
  groupVisible(h: AccessHeading, g: AccessGroup): boolean { return !this.q || this.m(h.name) || this.m(g.name) || g.leaves.some((l) => this.m(l.name)); }
  leafVisible(h: AccessHeading, g: AccessGroup, l: AccessLeaf): boolean { return !this.q || this.m(h.name) || this.m(g.name) || this.m(l.name); }
  get anyVisible(): boolean { return this.tree.some((h) => this.headingVisible(h)); }
  isOpen(h: AccessHeading): boolean { return this.q ? true : this.open.has(h.id); }
  showGroupRow(h: AccessHeading, g: AccessGroup): boolean { return h.groups.length > 1 || g.name !== h.name; }

  // ================= CHECKBOXES =================

  toggleLeaves(ls: AccessLeaf[], on: boolean): void {
    const next = new Set(this.draft);
    ls.forEach((l) => (on ? next.add(l.id) : next.delete(l.id)));
    this.draft = next;
  }
  toggleH(h: AccessHeading, on: boolean): void { this.toggleLeaves(this.leavesOfH(h), on); }
  toggleG(g: AccessGroup, on: boolean): void { this.toggleLeaves(g.leaves, on); }
  toggleLeaf(l: AccessLeaf, on: boolean): void { this.toggleLeaves([l], on); }
  selectAll(): void { this.draft = new Set(ALL_LEAVES.map((l) => l.id)); }
  clearAll(): void { this.draft = new Set(); }
  toggleOpen(h: AccessHeading): void { this.open.has(h.id) ? this.open.delete(h.id) : this.open.add(h.id); }
  expandAll(): void { this.open = new Set(this.tree.map((h) => h.id)); }
  collapseAll(): void { this.open = new Set(); }

  // ================= ROLE SWITCH / SAVE =================

  choose(name: string | null): void {
    this.bellOpen = false;
    this.pv = null; this.pvDenied = false;
    if (!name) { this.roleName = null; this.saved = new Set(); this.draft = new Set(); return; }
    const r = this.roles.find((x) => x.name === name);
    if (!r) return;
    this.roleName = name;
    this.saved = this.normalize(r.perms);
    this.draft = new Set(this.saved);
  }

  private guardUnsaved(go: () => void, label: string): void {
    if (!this.dirty) { go(); return; }
    this.after = go;
    this.unsavedText = `You have unsaved changes for ${this.role?.name}. Save them before you ${label}?`;
    this.unsavedOpen = true;
    this.bellOpen = false;
  }
  requestSwitch(name: string): void {
    if (name === this.roleName) return;
    this.guardUnsaved(() => this.choose(name), `switch to ${name}`);
  }

  save(done?: () => void): void {
    const r = this.role;
    if (!r || !this.dirty || this.saving) return;
    this.saving = true;
    const perms = this.toPerms();
    this.api.saveRole(r.name, perms, r.description).subscribe({
      next: (res) => {
        r.perms = res?.perms ?? perms;
        this.saved = this.normalize(r.perms);
        this.draft = new Set(this.saved);
        this.saving = false;
        const n = this.employeesOf(r.name).length;
        this.note(`Permissions updated for ${r.name} · ${this.grantedOf(r)} of ${this.totalLeaves} granted`);
        this.showToast(`Permissions saved for ${r.name} · applies to ${this.plural(n, 'employee')}`);
        done?.();
      },
      error: (err) => { this.saving = false; this.showToast(err?.error?.message || 'Could not save. Try again.', 'error'); }
    });
  }
  reset(): void { this.draft = new Set(this.saved); this.showToast('Restored last saved permissions'); }
  cancel(): void { this.draft = new Set(this.saved); this.roleName = null; this.saved = new Set(); this.draft = new Set(); }

  stay(): void { this.unsavedOpen = false; this.after = null; }
  discard(): void { const go = this.after; this.stay(); go?.(); }
  saveAndContinue(): void { const go = this.after; this.save(() => { this.stay(); go?.(); }); }

  // ================= ROLE CRUD =================

  openAddRole(): void { this.roleDlg = { open: true, mode: 'add', name: '', desc: '', err: '' }; }
  openEditRole(): void {
    const r = this.role; if (!r) return;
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
        next: () => { d.open = false; this.note(`Role "${name}" created`); this.showToast(`Role "${name}" created`); this.reload(name); },
        error: (e) => (d.err = e?.error?.message || 'Could not create role.')
      });
      return;
    }
    const old = this.roleName!;
    const perms = this.role?.perms ?? [];
    const finish = () => this.api.saveRole(name, perms, d.desc).subscribe({
      next: () => { d.open = false; this.note(`Role "${name}" updated`); this.showToast('Role updated'); this.reload(name); },
      error: (e) => (d.err = e?.error?.message || 'Could not update role.')
    });
    if (name !== old) this.api.renameRole(old, name).subscribe({ next: finish, error: (e) => (d.err = e?.error?.message || 'Could not rename role.') });
    else finish();
  }

  get members(): EmployeeRow[] { return this.role ? this.employeesOf(this.role.name) : []; }
  get otherRoles(): AccessRole[] { return this.roles.filter((r) => r.name !== this.roleName); }

  openDelete(): void {
    const r = this.role; if (!r || r.isSystem) return;
    this.delDlg = { open: true, target: this.otherRoles[0]?.name || '' };
  }
  confirmDelete(): void {
    const r = this.role; if (!r) return;
    const moves = this.members.length ? this.members.map((e) => this.api.assignRole(e.employeeId, this.delDlg.target)) : [];
    if (moves.length && !this.delDlg.target) { this.showToast('Choose a role to move employees to', 'error'); return; }
    (moves.length ? forkJoin(moves) : of([])).subscribe({
      next: () => this.api.deleteRole(r.name).subscribe({
        next: () => { this.delDlg.open = false; this.note(`Role "${r.name}" deleted`); this.showToast(`Role "${r.name}" deleted`); this.roleName = null; this.reload(); },
        error: (e) => this.showToast(e?.error?.message || 'Could not delete role.', 'error')
      }),
      error: (e) => this.showToast(e?.error?.message || 'Could not move employees.', 'error')
    });
  }

  // ================= EMPLOYEES =================

  assign(emp: EmployeeRow, role: string): void {
    if (!role || role === emp.role) return;
    this.api.assignRole(emp.employeeId, role).subscribe({
      next: (res) => { emp.role = res?.role ?? role; this.note(`${emp.name} moved to ${emp.role}`); this.showToast(`${emp.name} moved to ${emp.role}`); },
      error: (e) => this.showToast(e?.error?.message || 'Could not assign role.', 'error')
    });
  }

  // ================= PREVIEW =================

  openLeaf(l: AccessLeaf): void { this.pv = l.id; this.pvDenied = !this.on(l); }
  openUrl(): void { const l = ALL_LEAVES.find((x) => x.id === this.pvUrl); if (l) { this.pv = l.id; this.pvDenied = !this.on(l); } }
  get pvLeaf(): AccessLeaf | null { return this.pv ? this.leafMeta.get(this.pv)?.l || null : null; }

  // ================= BELL / TOAST =================

  private note(msg: string): void { this.log.unshift({ msg, time: Date.now() }); this.log = this.log.slice(0, 30); this.unread++; }
  toggleBell(ev: Event): void { ev.stopPropagation(); this.bellOpen = !this.bellOpen; if (this.bellOpen) this.unread = 0; }
  fmtTime(t: number): string { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

  showToast(msg: string, kind: 'ok' | 'error' = 'ok'): void {
    this.toastMsg = msg; this.toastKind = kind; this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 3200);
  }

  @HostListener('document:click') onDocClick(): void { this.bellOpen = false; }
  @HostListener('document:keydown', ['$event'])
  onKey(ev: KeyboardEvent): void {
    if (ev.key !== 'Escape') return;
    this.bellOpen = false;
    if (this.unsavedOpen) this.stay();
    else if (this.roleDlg.open) this.roleDlg.open = false;
    else if (this.delDlg.open) this.delDlg.open = false;
  }
}