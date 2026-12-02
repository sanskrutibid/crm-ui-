import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pf-esic-tax',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pf-esic-tax.html',
  styleUrl: './pf-esic-tax.css'
})
export class PfEsicTax {

  records = signal<any[]>([
    {
      id: 'EMP001',
      name: 'Rahul Sharma',
      image: 'assets/images/user.png',
      department: 'IT',
      pf: 1800,
      esic: 750,
      tax: 200,
      tds: 1500,
      total: 4250
    },
    {
      id: 'EMP002',
      name: 'Priya Patel',
      image: 'assets/images/user.png',
      department: 'HR',
      pf: 1750,
      esic: 650,
      tax: 200,
      tds: 1200,
      total: 3800
    },
    {
      id: 'EMP003',
      name: 'Amit Singh',
      image: 'assets/images/user.png',
      department: 'Sales',
      pf: 2000,
      esic: 900,
      tax: 200,
      tds: 1800,
      total: 4900
    }
  ]);

  // ADD: naye tab mein khaali form
  addRecord() {
    this.openFormTab('Add PF / ESIC / Tax Record', {
      id: '', name: '', department: '', pf: '', esic: '', tax: '', tds: ''
    });
  }

  // EDIT: naye tab mein us employee ka form
  editRecord(emp: any) {
    this.openFormTab('Edit PF / ESIC / Tax Record', emp);
  }

  // DELETE: confirm ke baad row hat jayegi
  deleteRecord(emp: any) {
    const ok = confirm(`Delete record of ${emp.name} (${emp.id})?`);
    if (!ok) return;

    this.records.update(list => list.filter(r => r !== emp));
  }

  private openFormTab(title: string, d: any) {
    const w = window.open('', '_blank');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(this.buildFormHtml(title, d));
    w.document.close();
    w.focus();
  }

  private esc(v: any): string {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private buildFormHtml(title: string, d: any): string {
    return `
    <html>
    <head>
      <title>${this.esc(title)}</title>
      <style>
        body{font-family:Arial,sans-serif;background:#f5f7fb;padding:30px;color:#1f2937}
        .box{background:#fff;max-width:560px;margin:auto;padding:28px;border-radius:16px;box-shadow:0 5px 20px rgba(0,0,0,.08)}
        h2{margin:0 0 20px}
        label{display:block;margin:14px 0 6px;font-weight:600}
        input{width:100%;height:44px;padding:0 12px;border:1px solid #d1d5db;border-radius:10px;font-size:14px;box-sizing:border-box}
        .actions{margin-top:24px;display:flex;gap:10px}
        button{border:none;border-radius:8px;padding:12px 22px;font-size:14px;font-weight:600;cursor:pointer;color:#fff}
        .save{background:#2563eb}
        .close{background:#6b7280}
      </style>
    </head>
    <body>
      <div class="box">
        <h2>${this.esc(title)}</h2>

        <label>Employee ID</label>
        <input value="${this.esc(d.id)}">

        <label>Employee Name</label>
        <input value="${this.esc(d.name)}">

        <label>Department</label>
        <input value="${this.esc(d.department)}">

        <label>PF (₹)</label>
        <input value="${this.esc(d.pf)}">

        <label>ESIC (₹)</label>
        <input value="${this.esc(d.esic)}">

        <label>Professional Tax (₹)</label>
        <input value="${this.esc(d.tax)}">

        <label>TDS (₹)</label>
        <input value="${this.esc(d.tds)}">

        <div class="actions">
          <button class="save" onclick="alert('Backend connect hone ke baad yahan se save hoga')">Save</button>
          <button class="close" onclick="window.close()">Close</button>
        </div>
      </div>
    </body>
    </html>`;
  }

}