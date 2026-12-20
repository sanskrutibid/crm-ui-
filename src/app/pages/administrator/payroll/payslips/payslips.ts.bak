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