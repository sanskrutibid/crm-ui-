import { Component, computed, inject, signal } from '@angular/core';
import { TAB_GROUPS, TabGroup } from './tab-access.config';
import { EmployeeAccess, TabAccessService } from './tab-access.service';

@Component({
  selector: 'app-tab-permission',
  standalone: true,
  templateUrl: './tab-permission.html',
  styleUrl: './tab-permission.css',
})
export class TabPermission {
  service = inject(TabAccessService);
  groups = TAB_GROUPS;

  open = signal(false);
  employees = signal<EmployeeAccess[]>([]);
  selectedId = signal('');
  checked = signal<Set<string>>(new Set());
  message = signal('');
  busy = signal(false);
  selected = computed(() => this.employees().find((e) => e.id === this.selectedId()));

  constructor() {
    this.service.load().subscribe();
  }

  show() {
    this.open.set(true);
    this.message.set('Loading employees...');
    this.service.getEmployees().subscribe({
      next: (list) => {
        this.employees.set(list);
        this.message.set(list.length ? '' : 'Pehle employee add karo.');
        this.select(this.selectedId());
      },
      error: () => this.message.set('Employees load nahi hue. Dobara try karo.'),
    });
  }

  select(id: string) {
    this.selectedId.set(id);
    this.checked.set(new Set(this.selected()?.tabs ?? []));
  }

  toggle(keys: string[], on: boolean) {
    const next = new Set(this.checked());
    keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
    this.checked.set(next);
    this.message.set('');
  }

  keys(group: TabGroup) {
    return group.tabs.map((t) => t.key);
  }

  all(group: TabGroup) {
    return group.tabs.every((t) => this.checked().has(t.key));
  }

  save() {
    const id = this.selectedId();
    const tabs = [...this.checked()];
    this.busy.set(true);
    this.service.save(id, tabs).subscribe({
      next: () => {
        this.employees.update((l) => l.map((e) => (e.id === id ? { ...e, tabs } : e)));
        this.message.set('Permission save ho gayi.');
        this.busy.set(false);
      },
      error: () => {
        this.message.set('Save nahi hua. Dobara try karo.');
        this.busy.set(false);
      },
    });
  }
}