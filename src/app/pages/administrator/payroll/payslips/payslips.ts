import { HostListener } from '@angular/core';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payslips',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payslips.html',
  styleUrl: './payslips.css'
})
export class Payslips {

  showExportMenu = false;

  openExportTab() {
    this.showExportMenu = false;

    const rowsHtml = this.payslips.map(p =>
      `<tr><td>${p.id}</td><td>${p.name}</td><td>${p.department}</td><td>${p.month}</td><td>${p.gross}</td><td>${p.deduction}</td><td>${p.net}</td><td>${p.status}</td></tr>`
    ).join('');

    const w = window.open('', '_blank');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(`<html><head><meta charset="UTF-8"><title>Payslips Export</title>
      <style>
        body{font-family:Arial,sans-serif;padding:24px;color:#1f2937}
        table{border-collapse:collapse;width:100%;margin-top:16px}
        th,td{border:1px solid #ddd;padding:8px 10px;text-align:left}
        th{background:#f1f5f9}
        button{background:#22c55e;color:#fff;border:none;padding:10px 18px;border-radius:8px;cursor:pointer;margin-right:8px;font-size:14px}
        @media print{.no-print{display:none}}
      </style></head>
      <body>
        <h2>Payslips - July 2026</h2>
        <div class="no-print">
          <button onclick="window.print()">Print / Save as PDF</button>
          <button onclick="dl()">Download CSV</button>
        </div>
        <table>
          <thead><tr><th>Employee ID</th><th>Name</th><th>Department</th><th>Month</th><th>Gross</th><th>Deduction</th><th>Net</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <script>
          function dl(){
            var rows = [].slice.call(document.querySelectorAll('tr')).map(function(tr){
              return [].slice.call(tr.children).map(function(c){ return '"' + c.innerText.replace(/"/g, '""') + '"'; }).join(',');
            }).join('\\r\\n');
            var blob = new Blob(['\\uFEFF' + rows], {type:'text/csv;charset=utf-8;'});
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'Payslips.csv';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
          }
        <\/script>
      </body></html>`);
    w.document.close();
    w.focus();
  }

  toggleExportMenu(event: Event) {
    event.stopPropagation();
    this.showExportMenu = !this.showExportMenu;
  }

  @HostListener('document:click')
  closeExportMenu() {
    this.showExportMenu = false;
  }



  exportData(type: 'excel' | 'csv' | 'pdf') {
    this.showExportMenu = false;

    const headers = ['Employee ID', 'Name', 'Department', 'Month', 'Gross', 'Deduction', 'Net', 'Status'];
    const rows = this.payslips.map(p => [p.id, p.name, p.department, p.month, p.gross, p.deduction, p.net, p.status]);

    if (type === 'csv') {
      const esc = (v: any) => `"${String(v).replace(/"/g, '""')}"`;
      const csv = [headers, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
      this.downloadFile('\uFEFF' + csv, 'Payslips.csv', 'text/csv;charset=utf-8;');
      return;
    }

    const table = `<table border="1" cellpadding="6" cellspacing="0">
      <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;

    if (type === 'excel') {
      const html = `<html><head><meta charset="UTF-8"></head><body>${table}</body></html>`;
      this.downloadFile(html, 'Payslips.xls', 'application/vnd.ms-excel;charset=utf-8;');
      return;
    }

    // PDF: print dialog mein "Save as PDF" select karo
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(`<html><head><meta charset="UTF-8"><title>Payslips</title>
      <style>body{font-family:Arial,sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th{background:#f1f5f9}</style>
      </head><body><h2>Payslips</h2>${table}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  }

  private downloadFile(content: string, fileName: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  payslips = [
    { id:'EMP001', name:'Rahul Sharma', image:'assets/images/user.png', department:'IT', month:'July 2026', gross:65000, deduction:4500, net:60500, status:'Generated' },
    { id:'EMP002', name:'Priya Patel', image:'assets/images/user.png', department:'HR', month:'July 2026', gross:58000, deduction:3900, net:54100, status:'Generated' },
    { id:'EMP003', name:'Amit Singh', image:'assets/images/user.png', department:'Sales', month:'July 2026', gross:72000, deduction:5200, net:66800, status:'Generated' },
    { id:'EMP004', name:'Sneha Verma', image:'assets/images/user.png', department:'Accounts', month:'July 2026', gross:60000, deduction:4300, net:55700, status:'Generated' },
    { id:'EMP005', name:'Mohit Jain', image:'assets/images/user.png', department:'Marketing', month:'July 2026', gross:55000, deduction:3700, net:51300, status:'Generated' }
  ];

  // VIEW: payslip naye tab/window mein khulegi
  viewPayslip(employee: any) {
    console.log('VIEW CLICKED', employee);

    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(this.buildPayslipHtml(employee));
    w.document.close();
    w.focus();
  }

  // DOWNLOAD: payslip .html file save hogi
  downloadPayslip(employee: any) {
    console.log('DOWNLOAD CLICKED', employee);

    const html = this.buildPayslipHtml(employee);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `Payslip_${employee.id}_${employee.month.replace(' ', '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // PRINT: naye window mein print dialog khulega
  printPayslip(employee: any) {
    console.log('PRINT CLICKED', employee);

    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(this.buildPayslipHtml(employee));
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  }

  private buildPayslipHtml(e: any): string {
    return `
    <html>
    <head>
      <title>Payslip - ${e.name}</title>
      <style>
        body{font-family:Arial,sans-serif;padding:30px;color:#1f2937}
        h2{margin:0 0 4px}
        .box{border:1px solid #ddd;border-radius:10px;padding:20px;max-width:600px}
        .row{display:flex;justify-content:space-between;padding:8px 0}
        .total{border-top:2px solid #1f2937;margin-top:8px;font-weight:bold;font-size:18px}
      </style>
    </head>
    <body>
      <div class="box">
        <h2>Payslip - ${e.month}</h2>
        <p><b>${e.name}</b> (${e.id}) | ${e.department}</p>
        <hr>
        <div class="row"><span>Gross Salary</span><span>₹ ${e.gross}</span></div>
        <div class="row"><span>Deduction</span><span>₹ ${e.deduction}</span></div>
        <div class="row total"><span>Net Salary</span><span>₹ ${e.net}</span></div>
      </div>
    </body>
    </html>`;
  }

}
