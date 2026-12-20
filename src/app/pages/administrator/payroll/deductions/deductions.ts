import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-deductions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './deductions.html',
  styleUrl: './deductions.css'
})
export class Deductions {

  deductions = signal<any[]>([
    {
      id: 'EMP001',
      name: 'Rahul Sharma',
      image: 'assets/images/user.png',
      department: 'IT',
      type: 'Professional Tax',
      amount: '200',
      month: 'July 2026',
      status: 'Applied'
    },
    {
      id: 'EMP002',
      name: 'Priya Patel',
      image: 'assets/images/user.png',
      department: 'HR',
      type: 'Loan EMI',
      amount: '2,500',
      month: 'July 2026',
      status: 'Applied'
    },
    {
      id: 'EMP003',
      name: 'Amit Singh',
      image: 'assets/images/user.png',
      department: 'Sales',
      type: 'Advance Salary',
      amount: '5,000',
      month: 'July 2026',
      status: 'Applied'
    }
  ]);

  // ADD: naye tab mein khaali form
  addDeduction() {
    this.openFormTab('Add Deduction', {
      id: '', name: '', department: '', type: '', amount: '', month: 'July 2026', status: 'Applied'
    });
  }

  // EDIT: naye tab mein us deduction ka form
  editDeduction(item: any) {
    this.openFormTab('Edit Deduction', item);
  }

  // DELETE: confirm ke baad row hat jayegi
  deleteDeduction(item: any) {
    const ok = confirm(`Delete deduction of ${item.name} (${item.type})?`);
    if (!ok) return;

    this.deductions.update(list => list.filter(d => d !== item));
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
    const types = ['Professional Tax', 'Loan EMI', 'Advance Salary', 'Late Penalty', 'Other'];
    const options = types
      .map(t => `<option ${t === d.type ? 'selected' : ''}>${t}</option>`)
      .join('');

    return `
    <html>
    <head>
      <title>${this.esc(title)}</title>
      <style>
        body{font-family:Arial,sans-serif;background:#f5f7fb;padding:30px;color:#1f2937}
        .box{background:#fff;max-width:560px;margin:auto;padding:28px;border-radius:16px;box-shadow:0 5px 20px rgba(0,0,0,.08)}
        h2{margin:0 0 20px}
        label{display:block;margin:14px 0 6px;font-weight:600}
        input,select{width:100%;height:44px;padding:0 12px;border:1px solid #d1d5db;border-radius:10px;font-size:14px;box-sizing:border-box}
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

        <label>Deduction Type</label>
        <select>${options}</select>

        <label>Amount (₹)</label>
        <input value="${this.esc(d.amount)}">

        <label>Month</label>
        <input value="${this.esc(d.month)}">

        <div class="actions">
          <button class="save" onclick="alert('Backend connect hone ke baad yahan se save hoga')">Save</button>
          <button class="close" onclick="window.close()">Close</button>
        </div>
      </div>
    </body>
    </html>`;
  }

}