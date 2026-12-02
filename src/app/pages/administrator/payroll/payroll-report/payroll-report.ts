import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payroll-report',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payroll-report.html',
  styleUrl: './payroll-report.css'
})
export class PayrollReport {

  summaryCards = [
    { title: 'Employees', value: 125, icon: 'fas fa-users', color: 'blue' },
    { title: 'Gross Payroll', value: '₹18.75L', icon: 'fas fa-wallet', color: 'green' },
    { title: 'Total Deductions', value: '₹2.10L', icon: 'fas fa-minus-circle', color: 'orange' },
    { title: 'Net Payroll', value: '₹16.65L', icon: 'fas fa-money-check', color: 'red' }
  ];

  reports = [
    { name: 'Rahul Sharma', department: 'IT', gross: '65000', bonus: '5000', deduction: '4500', net: '65500', status: 'Paid' },
    { name: 'Priya Patel', department: 'HR', gross: '58000', bonus: '2500', deduction: '3900', net: '56600', status: 'Paid' },
    { name: 'Amit Singh', department: 'Sales', gross: '72000', bonus: '8000', deduction: '5200', net: '74800', status: 'Paid' }
  ];

  // EXCEL: .csv file download hogi (Excel mein khulti hai)
  exportExcel() {
    const header = ['Employee', 'Department', 'Gross Salary', 'Bonus', 'Deduction', 'Net Salary', 'Status'];

    const rows = this.reports.map(r => [
      r.name, r.department, r.gross, r.bonus, r.deduction, r.net, r.status
    ]);

    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    // \uFEFF = BOM, taaki Excel mein text sahi dikhe
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'Payroll_Report_July_2026.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // PDF: naye tab mein print dialog khulta hai, wahan "Save as PDF" chuno
  exportPdf() {
    this.openReportTab();
  }

  // PRINT: naye tab mein print dialog khulta hai
  printReport() {
    this.openReportTab();
  }

  private openReportTab() {
    const w = window.open('', '_blank', 'width=1000,height=800');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(this.buildReportHtml());
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  }

  private esc(v: any): string {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private buildReportHtml(): string {
    const cards = this.summaryCards
      .map(c => `<div class="card"><h3>${this.esc(c.value)}</h3><p>${this.esc(c.title)}</p></div>`)
      .join('');

    const rows = this.reports
      .map(r => `
        <tr>
          <td>${this.esc(r.name)}</td>
          <td>${this.esc(r.department)}</td>
          <td>₹ ${this.esc(r.gross)}</td>
          <td>₹ ${this.esc(r.bonus)}</td>
          <td>₹ ${this.esc(r.deduction)}</td>
          <td><b>₹ ${this.esc(r.net)}</b></td>
          <td>${this.esc(r.status)}</td>
        </tr>`)
      .join('');

    return `
    <html>
    <head>
      <title>Payroll Report - July 2026</title>
      <style>
        body{font-family:Arial,sans-serif;padding:30px;color:#1f2937}
        h2{margin:0 0 4px}
        .sub{color:#6b7280;margin:0 0 20px}
        .cards{display:flex;gap:14px;margin-bottom:24px}
        .card{flex:1;border:1px solid #ddd;border-radius:10px;padding:14px}
        .card h3{margin:0 0 4px;font-size:20px}
        .card p{margin:0;color:#6b7280;font-size:13px}
        table{width:100%;border-collapse:collapse}
        th{background:#f5f7fb;text-align:left}
        th,td{padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:14px}
      </style>
    </head>
    <body>
      <h2>Payroll Report</h2>
      <p class="sub">Monthly Payroll Analytics - July 2026</p>
      <div class="cards">${cards}</div>
      <table>
        <thead>
          <tr>
            <th>Employee</th><th>Department</th><th>Gross Salary</th>
            <th>Bonus</th><th>Deduction</th><th>Net Salary</th><th>Status</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
    </html>`;
  }

}