import { HostListener } from '@angular/core';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-assets-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './assets-list.html',
  styleUrl: './assets-list.css'
})
export class AssetsList {

  deleteAsset(asset: any) {
    if (!confirm('Kya aap is asset ko delete karna chahte ho?')) { return; }
    const i = this.assets.indexOf(asset);
    if (i > -1) { this.assets.splice(i, 1); }
  }

  editAsset(asset: any) {
    const index = this.assets.indexOf(asset);
    const w = window.open('', '_blank');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    const fields = Object.keys(asset).map(k =>
      `<label>${k}</label><input data-k="${k}" data-t="${typeof asset[k]}" value="${String(asset[k]).replace(/"/g, '&quot;')}">`
    ).join('');
    w.document.open();
    w.document.write(`<html><head><meta charset="UTF-8"><title>Edit Asset</title>
      <style>
        body{font-family:Arial,sans-serif;padding:30px;background:#f8fafc;color:#1f2937}
        .box{max-width:520px;margin:auto;background:#fff;border-radius:12px;padding:24px;box-shadow:0 4px 16px rgba(0,0,0,.08)}
        h2{margin-top:0}
        label{display:block;margin:14px 0 6px;font-size:14px;font-weight:600;text-transform:capitalize}
        input{width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box}
        .actions{margin-top:22px;display:flex;gap:10px}
        button{padding:10px 20px;border:none;border-radius:8px;font-size:14px;cursor:pointer;color:#fff}
        .save{background:#0d5bd7}
        .cancel{background:#6b7280}
      </style></head>
      <body>
        <div class="box">
          <h2>Edit Asset</h2>
          ${fields}
          <div class="actions">
            <button class="save" onclick="save()">Save</button>
            <button class="cancel" onclick="window.close()">Cancel</button>
          </div>
        </div>
        <script>
          function save(){
            var data = {};
            document.querySelectorAll('input').forEach(function(i){
              data[i.dataset.k] = i.dataset.t === 'number' ? Number(i.value) : i.value;
            });
            window.opener.postMessage({ type: 'asset-edit', index: ${index}, data: data }, '*');
            window.close();
          }
        <\/script>
      </body></html>`);
    w.document.close();
    w.focus();
  }

  @HostListener('window:message', ['$event'])
  onAssetMessage(e: MessageEvent) {
    if (e.origin !== window.location.origin) { return; }
    if (e.data && e.data.type === 'asset-edit' && this.assets[e.data.index]) {
      Object.assign(this.assets[e.data.index], e.data.data);
    }
  }

  openAddAsset() {
    console.log('ADD CLICKED');
    const w = window.open('', '_blank');
    if (!w) {
      alert('Popup blocked. Address bar mein popup allow karo.');
      return;
    }
    w.document.open();
    w.document.write(`<html><head><meta charset="UTF-8"><title>Add Asset</title>
      <style>
        body{font-family:Arial,sans-serif;padding:30px;background:#f8fafc;color:#1f2937}
        .box{max-width:520px;margin:auto;background:#fff;border-radius:12px;padding:24px;box-shadow:0 4px 16px rgba(0,0,0,.08)}
        h2{margin-top:0}
        label{display:block;margin:14px 0 6px;font-size:14px;font-weight:600}
        input,select{width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box}
        .actions{margin-top:22px;display:flex;gap:10px}
        button{padding:10px 20px;border:none;border-radius:8px;font-size:14px;cursor:pointer;color:#fff}
        .save{background:#0d5bd7}
        .cancel{background:#6b7280}
      </style></head>
      <body>
        <div class="box">
          <h2>Add Asset</h2>
          <label>Asset Name</label><input id="name" placeholder="e.g. Dell Laptop">
          <label>Asset Code</label><input id="code" placeholder="e.g. AST-001">
          <label>Category</label>
          <select id="cat"><option>Laptop</option><option>Mobile</option><option>Furniture</option><option>Other</option></select>
          <label>Purchase Date</label><input id="date" type="date">
          <label>Status</label>
          <select id="status"><option>Available</option><option>Assigned</option><option>Under Repair</option></select>
          <div class="actions">
            <button class="save" onclick="save()">Save</button>
            <button class="cancel" onclick="window.close()">Cancel</button>
          </div>
        </div>
        <script>
          function save(){
            var n = document.getElementById('name').value.trim();
            if(!n){ alert('Asset Name daalo'); return; }
            alert('Asset "' + n + '" save hua (abhi demo hai, API jodna baaki hai)');
            window.close();
          }
        <\/script>
      </body></html>`);
    w.document.close();
    w.focus();
  }

  assets = [

    {
      id:'AST001',
      name:'Dell Latitude 5440',
      category:'Laptop',
      brand:'Dell',
      serial:'DL123456',
      employee:'Rahul Sharma',
      status:'Assigned',
      purchaseDate:'12-Jan-2026'
    },

    {
      id:'AST002',
      name:'HP ProBook',
      category:'Laptop',
      brand:'HP',
      serial:'HP785421',
      employee:'Available',
      status:'Available',
      purchaseDate:'20-Feb-2026'
    },

    {
      id:'AST003',
      name:'Lenovo Monitor',
      category:'Monitor',
      brand:'Lenovo',
      serial:'LN458796',
      employee:'Priya Patel',
      status:'Assigned',
      purchaseDate:'15-Mar-2026'
    },

    {
      id:'AST004',
      name:'Apple iPhone 15',
      category:'Mobile',
      brand:'Apple',
      serial:'APL987654',
      employee:'Maintenance',
      status:'Maintenance',
      purchaseDate:'01-Apr-2026'
    }

  ];

}
