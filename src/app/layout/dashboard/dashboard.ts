// src/app/layout/dashboard/dashboard.ts : naya Super Admin dashboard + purana ACCESS_DIRECTIVES (admin access)
import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { DashboardService } from './dashboard.service';
import { DashboardFilterService, DashboardFilters } from './dashboard-filter.service';
import { AuthService } from '../../pages/auth/auth.service';

// OLD: admin access directives
import { ACCESS_DIRECTIVES } from '../../shared/directives/access-lock.directive';

const PRESET_LABELS: Record<string, string> = {
  today: "Today's leads",
  yesterday: "Yesterday's leads",
  week: 'This week',
  lastweek: 'Last week',
  month: 'This month',
  lastmonth: 'Last month',
  quarter: 'This quarter',
  year: 'This year',
  custom: 'Custom range'
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule, ...ACCESS_DIRECTIVES],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class Dashboard implements OnInit, OnDestroy {
  private dashboardService = inject(DashboardService);
  private filterService = inject(DashboardFilterService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);

  currentUser$ = this.authService.currentUser$;

  isBrowser = false;
  loading = true;
  error = '';
  data: any = null;
  filters!: DashboardFilters;

  /* local UI state (no API call needed) */
  lp: 'today' | 'yesterday' | 'week' | 'month' = 'today';
  fuTab: 'today' | 'upcoming' | 'overdue' | 'completed' | 'pending' = 'today';
  lbSort = 'conv';
  occView: 'today' | 'week' | 'month' | 'all' = 'week';

  readonly lpOptions = [
    { v: 'today', l: 'Today' },
    { v: 'yesterday', l: 'Yesterday' },
    { v: 'week', l: 'This week' },
    { v: 'month', l: 'This month' }
  ];
  readonly fuTabs = [
    { v: 'today', l: "Today's" },
    { v: 'upcoming', l: 'Upcoming' },
    { v: 'overdue', l: 'Overdue' },
    { v: 'completed', l: 'Completed' },
    { v: 'pending', l: 'Pending' }
  ];
  readonly lbOptions = [
    { v: 'conv', l: 'Highest conversions', k: 'converted' },
    { v: 'rate', l: 'Highest conversion rate', k: 'rate' },
    { v: 'value', l: 'Highest deal value', k: 'value' },
    { v: 'fu', l: 'Highest follow-up completion', k: 'fuRate' },
    { v: 'visits', l: 'Highest site visits', k: 'visits' },
    { v: 'handled', l: 'Most leads handled', k: 'assigned' }
  ];
  readonly occTabs = [
    { v: 'today', l: 'Today' },
    { v: 'week', l: 'This week' },
    { v: 'month', l: 'This month' },
    { v: 'all', l: 'All upcoming' }
  ];

  private sub?: Subscription;

  ngOnInit(): void {
    this.isBrowser = isPlatformBrowser(this.platformId);
    if (!this.isBrowser) return;

    this.sub = this.filterService.filters$
      .pipe(
        tap(f => {
          this.filters = f;
          this.loading = true;
          this.error = '';
          this.cdr.markForCheck();
        }),
        switchMap(f =>
          this.dashboardService.getSuperAdminDashboard(f).pipe(
            catchError(err => {
              console.error('Dashboard load failed', err);
              this.error = err?.error?.message || 'Could not load dashboard data.';
              return of(null);
            })
          )
        )
      )
      .subscribe(res => {
        this.loading = false;
        if (res) this.data = res;
        this.cdr.detectChanges();
      });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  openEditor(): void {
    this.filterService.openEditor();
  }

  clearFilters(): void {
    this.filterService.reset();
  }

  reload(): void {
    this.filterService.apply({ ...this.filterService.value });
  }

  /* ================= formatting helpers ================= */
  fmtN(n: number): string {
    return Math.round(Number(n) || 0).toLocaleString('en-IN');
  }

  money(n: number): string {
    const v = Number(n) || 0;
    if (v >= 1e7) return '₹' + (v / 1e7).toFixed(2) + ' Cr';
    if (v >= 1e5) return '₹' + (v / 1e5).toFixed(2) + ' L';
    return '₹' + this.fmtN(v);
  }

  delta(cur: number, prev: number): { t: string; k: string } {
    if (!prev && !cur) return { t: '–', k: 'fl' };
    if (!prev) return { t: 'new', k: 'up' };
    const v = Math.round(((cur - prev) / prev) * 1000) / 10;
    return { t: (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v) + '%', k: v > 0 ? 'up' : v < 0 ? 'dn' : 'fl' };
  }

  barW(v: number, max: number): number {
    return max ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
  }

  distributionShare(value: number, items: { count: number }[]): number {
    const total = (items || []).reduce((sum, item) => sum + (Number(item.count) || 0), 0);
    return total ? Math.max(0, Math.min(100, (Number(value) / total) * 100)) : 0;
  }

  maxOf(list: any[], key = 'count'): number {
    return Math.max(1, ...(list || []).map(x => Number(x[key]) || 0));
  }

  hasFunnelData(): boolean {
    return (this.data?.funnel || []).some((stage: { count: number }) => Number(stage.count) > 0);
  }

  initials(name: string): string {
    return (name || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  }

  color(i: number): string {
    return `var(--sa-c${(i % 8) + 1})`;
  }

  /* ================= sparkline ================= */
  spark(values: number[]): { line: string; area: string } {
    const v = values?.length > 1 ? values : [0, 0];
    const n = v.length;
    const mx = Math.max(1, ...v);
    const pts = v.map((x, i) => `${(i / (n - 1)) * 100},${24 - (x / mx) * 22}`);
    return { line: pts.join(' '), area: `0,26 ${pts.join(' ')} 100,26` };
  }

  /* ================= pie chart ================= */
  pieSlices(pie: { label: string; value: number }[]): any[] {
    const items = (pie || []).filter(d => d.value > 0);
    const tot = items.reduce((s, d) => s + d.value, 0) || 1;
    const r = 60, cx = 70, cy = 70;
    let a = -Math.PI / 2;
    return items.map((d, i) => {
      const ang = (d.value / tot) * Math.PI * 2;
      let path: string;
      if (ang >= Math.PI * 2 - 1e-6) {
        path = `M${cx},${cy - r} A${r},${r} 0 1 1 ${cx},${cy + r} A${r},${r} 0 1 1 ${cx},${cy - r}Z`;
      } else {
        const x1 = cx + r * Math.cos(a), y1 = cy + r * Math.sin(a);
        a += ang;
        const x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a);
        path = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${ang > Math.PI ? 1 : 0} 1 ${x2},${y2}Z`;
      }
      if (ang >= Math.PI * 2 - 1e-6) a += ang;
      return { path, label: d.label, value: d.value, color: this.color(i) };
    });
  }

  /* ================= derived views ================= */
  get presetLabel(): string {
    return PRESET_LABELS[this.data?.filters?.preset] || '';
  }

  get activeChips(): { k: string; l: string; v: string }[] {
    if (!this.data) return [];
    const f = this.data.filters || {};
    const lab = this.data.filterLabels || {};
    const chips: { k: string; l: string; v: string }[] = [];
    const range =
      f.preset === 'custom' ? `${f.from} → ${f.to}` : PRESET_LABELS[f.preset] || f.preset;
    chips.push({ k: 'preset', l: 'Date', v: range });
    if (f.employee) chips.push({ k: 'employee', l: 'Employee', v: lab.employee || f.employee });
    if (f.source) chips.push({ k: 'source', l: 'Lead source', v: f.source });
    if (f.status) chips.push({ k: 'status', l: 'Lead status', v: f.status });
    if (f.project) chips.push({ k: 'project', l: 'Project', v: lab.project || f.project });
    if (f.propertyType) chips.push({ k: 'propertyType', l: 'Property type', v: f.propertyType });
    if (f.stage) chips.push({ k: 'stage', l: 'Opportunity stage', v: f.stage });
    return chips;
  }

  /** tallest bar in the monthly trend chart */
  get maxTrend(): number {
    const s: any[] = this.data?.comparison?.series || [];
    return Math.max(1, ...s.flatMap(x => x.data));
  }

  get lpCard(): { count: number; prev: number } {
    return this.data?.kpis?.newLeads?.[this.lp] || { count: 0, prev: 0 };
  }

  get leaderboardRows(): any[] {
    const key = this.lbOptions.find(o => o.v === this.lbSort)?.k || 'converted';
    return [...(this.data?.leaderboard || [])].sort(
      (a, b) => b[key] - a[key] || b.converted - a.converted
    );
  }

  get followUpRows(): any[] {
    const rows: any[] = this.data?.followUps?.rows || [];
    return rows
      .filter(r => (this.fuTab === 'pending' ? r.category !== 'completed' : r.category === this.fuTab))
      .slice(0, 60);
  }

  fuCount(tab: string): number {
    return this.data?.followUps?.counts?.[tab] ?? 0;
  }

  /** Birthdays / anniversaries / holidays for the selected tab (+ fallback note). */
  get occasion(): { rows: any[]; note: string } {
    const all: any[] = this.data?.occasions || [];
    const today = new Date((this.data?.meta?.today || '') + 'T00:00:00Z');
    const eom = Math.round(
      (Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0) - today.getTime()) / 864e5
    );
    const lim = { today: 0, week: 7, month: eom, all: 366 }[this.occView];
    let rows = all.filter(o => o.days <= lim);
    let note = '';
    if (!rows.length) {
      rows = all.filter(o => o.days <= 7);
      note = 'Nothing in this view. Showing the next 7 days.';
      if (!rows.length) {
        rows = all.slice(0, 5);
        note = 'Showing the next occasions.';
      }
    }
    return { rows, note };
  }

  whenLabel(days: number): string {
    return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`;
  }

  statusLabel(n: number | null, key: string): string {
    return key === 'followups' ? 'by follow-up date' : n === null ? '' : `${n}%`;
  }

  routeForStatus(): string {
    return '/all-leads';
  }

  /* ================= export (xlsx) ================= */
  async exportKpi(): Promise<void> {
    if (!this.data || !this.isBrowser) return;
    const XLSX = await import('xlsx');
    const d = this.data;
    const k = d.kpis;
    const wb = XLSX.utils.book_new();
    const add = (name: string, rows: any[][]) =>
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name.slice(0, 31));

    add('Applied filters', [
      ['Filter', 'Value'],
      ...this.activeChips.map(c => [c.l, c.v]),
      ['Date range', `${d.meta.range.from} to ${d.meta.range.to}`],
      ['Generated', new Date().toLocaleString('en-IN')]
    ]);
    add('KPI Summary', [
      ['Metric', 'Current period', 'Previous period'],
      ['Total leads', k.leads.total, k.leads.prev],
      ['Opportunities', k.opportunities.total, k.opportunities.prev],
      ['Properties', k.properties.total, k.properties.prev],
      ['Projects', k.projects.total, k.projects.prev],
      ['Deal value (converted leads)', k.revenue.value, k.revenue.prev]
    ]);
    add('Lead status', [['Status', 'Leads', '% of total'], ...d.leadStatus.map((s: any) => [s.label, s.count, s.percent ?? ''])]);
    add('Conversion', [['Stage', 'Leads', '% of total', '% of previous', 'Drop-off %'],
      ...d.funnel.map((f: any) => [f.label, f.count, f.ofTotal, f.ofPrev, f.drop])]);
    add('Lead sources', [['Source', 'Leads', 'Interested', 'Follow-ups', 'Visits', 'Converted', 'Rate %', 'Deal value'],
      ...d.sources.rows.map((r: any) => [r.source, r.leads, r.interested, r.followups, r.visits, r.converted, r.rate, r.value])]);
    add('Employee performance', [['Employee', 'Assigned', 'Contacted', 'Follow-up completion %', 'Interested', 'Visits done', 'Converted', 'Conv. rate %', 'Deal value', 'Avg deal', 'Overdue'],
      ...d.leaderboard.map((r: any) => [r.name, r.assigned, r.contacted, r.fuRate, r.interested, r.visits, r.converted, r.rate, r.value, r.avg, r.overdue])]);

    XLSX.writeFile(wb, `KPI_report_${d.meta.today}.xlsx`);
  }
}