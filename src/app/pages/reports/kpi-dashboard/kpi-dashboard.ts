import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef, Inject, OnDestroy, OnInit,
  PLATFORM_ID, ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import type { Chart as ChartJs } from 'chart.js';
import {
  KpiDashboardData, KpiDashboardService, KpiFilters, KpiQuery,
} from './kpi-dashboard.service';

type ChartId = 'c1' | 'c3' | 'c4' | 'c5' | 'c6';

@Component({
  selector: 'app-kpi-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './kpi-dashboard.html',
  styleUrls: ['./kpi-dashboard.css'],
})
export class KpiDashboard implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('dash') dashEl!: ElementRef<HTMLElement>;
  @ViewChild('c1') c1!: ElementRef<HTMLCanvasElement>;
  @ViewChild('c3') c3!: ElementRef<HTMLCanvasElement>;
  @ViewChild('c4') c4!: ElementRef<HTMLCanvasElement>;
  @ViewChild('c5') c5!: ElementRef<HTMLCanvasElement>;
  @ViewChild('c6') c6!: ElementRef<HTMLCanvasElement>;

  q: KpiQuery = { range: 'month', employee: 'all', department: 'all' };
  reportType: 'all' | 'prod' | 'lead' | 'att' = 'all';
  filters: KpiFilters = { employees: [], departments: [] };
  data: KpiDashboardData | null = null;
  loading = false;
  error = '';
  exporting = false;

  private charts: Partial<Record<ChartId, ChartJs>> = {};
  private ChartCtor: typeof ChartJs | null = null;
  private viewReady = false;
  private isBrowser: boolean;

  constructor(
    private api: KpiDashboardService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.api.getFilters().subscribe({ next: f => (this.filters = f), error: () => {} });
    this.load();
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.drawCharts();
  }

  ngOnDestroy(): void {
    Object.values(this.charts).forEach(c => c?.destroy());
  }

  /** employee dropdown follows the selected department */
  get employeeOptions() {
    return this.filters.employees.filter(
      e => this.q.department === 'all' || e.department === this.q.department,
    );
  }

  onDepartmentChange(): void {
    if (!this.employeeOptions.some(e => e.id === this.q.employee)) this.q.employee = 'all';
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.getDashboard(this.q).subscribe({
      next: d => {
        this.data = d;
        this.cards = this.buildCards();
        this.loading = false;
        this.cdr.detectChanges();
        this.drawCharts();
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to load KPI data';
      },
    });
  }

  trackCard = (_: number, c: { title: string }) => c.title;

  show(section: 'prod' | 'lead' | 'att'): boolean {
    return this.reportType === 'all' || this.reportType === section;
  }

  get isEmpty(): boolean {
    const d = this.data;
    return !!d && d.perEmployee.length === 0;
  }

  get summaryLine(): string {
    const d = this.data;
    if (!d) return '';
    const emp = this.q.employee === 'all' ? 'All Employees' : this.filters.employees.find(e => e.id === this.q.employee)?.name;
    const rt = { all: 'All Reports', prod: 'Productivity', lead: 'Customers', att: 'Attendance' }[this.reportType];
    return `Period: ${d.period.from} to ${d.period.to} • Compared with ${d.period.prevFrom} to ${d.period.prevTo} • Employee: ${emp} • Department: ${this.q.department === 'all' ? 'All' : this.q.department} • Report: ${rt}`;
  }

  /** KPI cards (built once per load, not on every change detection) */
  cards: { title: string; icon: string; value: string; cmp: any }[] = [];

  private buildCards() {
    const k = this.data?.kpis;
    if (!k) return [];
    const v = (x: { value: number; suffix: string }) => `${x.value}${x.suffix}`;
    return [
      { title: 'Total Employees', icon: '👥', value: String(k.totalEmployees), cmp: null },
      { title: 'Active Employees', icon: '✅', value: String(k.activeEmployees), cmp: null },
      { title: 'Inactive Employees', icon: '⛔', value: String(k.inactiveEmployees), cmp: null },
      { title: 'New Customers', icon: '🧑‍💼', value: v(k.newCustomers), cmp: k.newCustomers },
      { title: 'Total Follow-ups', icon: '📞', value: v(k.totalFollowups), cmp: k.totalFollowups },
      { title: 'Pending Follow-ups', icon: '⏳', value: v(k.pendingFollowups), cmp: k.pendingFollowups },
      { title: 'Completed Follow-ups', icon: '✔️', value: v(k.completedFollowups), cmp: k.completedFollowups },
      { title: 'Employee Productivity', icon: '⚡', value: v(k.productivity), cmp: k.productivity },
      { title: 'Attendance Overview', icon: '🗓️', value: v(k.attendance), cmp: k.attendance },
    ];
  }

  // ───────────────────────── charts ─────────────────────────

  private chartConfig(): Record<ChartId, { type: 'bar' | 'line' | 'doughnut'; labels: string[]; datasets: any[] }> {
    const d = this.data!;
    const names = d.perEmployee.map(x => x.name);
    return {
      c1: { type: 'bar', labels: names, datasets: [
        { label: 'Completed', data: d.perEmployee.map(x => x.followupsDone), backgroundColor: '#0b7bd1' },
        { label: 'Pending', data: d.perEmployee.map(x => x.followupsPending), backgroundColor: '#f0a030' }] },
      c4: { type: 'bar', labels: names, datasets: [
        { label: 'Productivity %', data: d.perEmployee.map(x => x.productivity), backgroundColor: '#0b7bd1' },
        { label: 'Attendance %', data: d.perEmployee.map(x => x.attendance), backgroundColor: '#2eaa4a' }] },
      c3: { type: 'line', labels: d.series.labels, datasets: [
        { label: 'New Customers', data: d.series.newCustomers, borderColor: '#2eaa4a' },
        { label: 'Follow-ups done', data: d.series.followupsDone, borderColor: '#f0a030' }] },
      c6: { type: 'line', labels: d.series.labels, datasets: [
        { label: 'Cumulative Customers', data: d.series.cumulativeCustomers, borderColor: '#2eaa4a' }] },
      c5: { type: 'doughnut', labels: ['Present', 'Leave', 'Absent'], datasets: [
        { data: [d.attendance.present, d.attendance.leave, d.attendance.absent], backgroundColor: ['#2eaa4a', '#f0a030', '#d64545'] }] },
    };
  }

  private async drawCharts(): Promise<void> {
    if (!this.isBrowser || !this.viewReady || !this.data) return;
    if (!this.ChartCtor) {
      const m = await import('chart.js');
      m.Chart.register(...m.registerables);
      this.ChartCtor = m.Chart;
    }
    const cfg = this.chartConfig();
    (Object.keys(cfg) as ChartId[]).forEach(id => {
      this.charts[id]?.destroy();
      const el = this[id]?.nativeElement;
      if (!el) return;
      const { type, labels, datasets } = cfg[id];
      this.charts[id] = new this.ChartCtor!(el, {
        type,
        data: { labels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: { legend: { position: 'bottom' } },
          elements: { line: { tension: 0.3 } },
        },
      });
    });
  }

  // ───────────────────────── exports ─────────────────────────

  private fname(s: string): string {
    return `Vaultstone_${s}_${this.data!.period.from}_to_${this.data!.period.to}`;
  }

  private filterRows(): any[][] {
    const d = this.data!;
    return [
      ['Vaultstone CRM Performance Dashboard'],
      ['Generated', new Date().toLocaleString()],
      ['Period', `${d.period.from} to ${d.period.to}`],
      ['Employee', this.q.employee === 'all' ? 'All Employees' : this.filters.employees.find(e => e.id === this.q.employee)?.name],
      ['Department', this.q.department],
    ];
  }

  private tableRows() {
    return this.data!.perEmployee.map(x => ({
      Employee: x.name, Department: x.department, Status: x.status, Customers: x.customers,
      'Follow-ups Done': x.followupsDone, 'Follow-ups Pending': x.followupsPending,
      'Productivity %': x.productivity, 'Attendance %': x.attendance,
    }));
  }

  exportExcel(): void {
    if (!this.data) return;
    const wb = XLSX.utils.book_new();
    const kp = this.cards.map(c => [c.title, c.value]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([...this.filterRows(), [], ['KPI', 'Value'], ...kp]), 'KPI Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.tableRows()), 'Employee Performance');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.data.perEmployee.map(x => ({
      Employee: x.name, Present: x.present, Leave: x.leave, Absent: x.absent, 'Attendance %': x.attendance }))), 'Attendance');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.data.perEmployee.map(x => ({
      Employee: x.name, 'New Customers': x.customers, 'Leads Assigned': x.leadsAssigned, 'Leads Won': x.leadsWon, 'Leads Lost': x.leadsLost }))), 'Customers');
    wb.SheetNames.forEach(n => (wb.Sheets[n]['!cols'] = Array(10).fill({ wch: 22 })));
    XLSX.writeFile(wb, this.fname('Dashboard') + '.xlsx');
  }

  exportKpi(i: number): void {
    if (!this.data) return;
    const c = this.cards[i];
    const map: Record<string, (x: any) => any> = {
      'New Customers': x => x.customers, 'Total Follow-ups': x => x.followupsDone + x.followupsPending,
      'Pending Follow-ups': x => x.followupsPending, 'Completed Follow-ups': x => x.followupsDone,
      'Employee Productivity': x => x.productivity + '%', 'Attendance Overview': x => x.attendance + '%',
    };
    const pick = map[c.title] ?? ((x: any) => x.status);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([...this.filterRows(), [], [c.title, c.value]]), 'Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.data.perEmployee.map(x => ({
      Employee: x.name, Department: x.department, Status: x.status, [c.title]: pick(x) }))), 'Employee-wise');
    XLSX.writeFile(wb, this.fname(c.title.replace(/\W+/g, '_')) + '.xlsx');
  }

  exportTable(): void {
    if (!this.data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.tableRows()), 'Employee Performance');
    XLSX.writeFile(wb, this.fname('Employee_Table') + '.xlsx');
  }

  exportChartPng(id: ChartId): void {
    const el = this[id]?.nativeElement;
    if (!el || !this.data) return;
    const a = document.createElement('a');
    a.href = el.toDataURL('image/png');
    a.download = this.fname(id) + '.png';
    a.click();
  }

  exportChartXlsx(id: ChartId): void {
    if (!this.data) return;
    const { labels, datasets } = this.chartConfig()[id];
    const rows = labels.map((l, i) => {
      const o: any = { Label: l };
      datasets.forEach(ds => (o[ds.label || 'Value'] = ds.data[i]));
      return o;
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Chart Data');
    XLSX.writeFile(wb, this.fname(id) + '.xlsx');
  }

  async exportPdf(): Promise<void> {
    if (!this.data || this.exporting) return;
    this.exporting = true;
    const hidden = this.dashEl.nativeElement.querySelectorAll<HTMLElement>('[data-x]');
    hidden.forEach(x => (x.style.visibility = 'hidden'));
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const cv = await html2canvas(this.dashEl.nativeElement, { scale: 1.5, backgroundColor: '#fff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = 190, H = (cv.height * W) / cv.width, pg = 277;
      pdf.setFontSize(9);
      pdf.text(`Report date: ${new Date().toLocaleString()}  |  ${this.summaryLine}`.slice(0, 180), 10, 7);
      const img = cv.toDataURL('image/jpeg', 0.92);
      for (let y = 0; y < H; y += pg) {
        if (y > 0) pdf.addPage();
        pdf.addImage(img, 'JPEG', 10, 12 - y, W, H);
        if (y + pg < H) { pdf.setFillColor(255, 255, 255); pdf.rect(0, 12 + pg, 210, 40, 'F'); }
        if (y > 0) { pdf.setFillColor(255, 255, 255); pdf.rect(0, 0, 210, 12, 'F'); }
      }
      pdf.save(this.fname('Dashboard') + '.pdf');
    } finally {
      hidden.forEach(x => (x.style.visibility = ''));
      this.exporting = false;
    }
  }
}