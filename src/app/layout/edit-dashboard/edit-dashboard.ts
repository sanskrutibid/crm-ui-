import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DashboardFilterService, DashboardFilters } from '../dashboard/dashboard-filter.service';
import { DashboardService } from '../dashboard/dashboard.service';

@Component({
  selector: 'app-edit-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="ed-backdrop" *ngIf="open" (click)="close()">
      <div class="ed-modal" (click)="$event.stopPropagation()">

        <div class="ed-header">
          <h5>Edit Dashboard</h5>
          <button type="button" class="ed-x" (click)="close()">&times;</button>
        </div>

        <div class="ed-body">
          <p class="ed-msg" *ngIf="loading">Loading options...</p>
          <p class="ed-msg ed-err" *ngIf="error">{{ error }}</p>

          <div class="ed-grid" *ngIf="options">

            <label>Date range
              <select [(ngModel)]="draft.preset">
                <option *ngFor="let p of options.presets" [ngValue]="p.value">{{ p.label }}</option>
              </select>
            </label>

            <ng-container *ngIf="draft.preset === 'custom'">
              <label>From <input type="date" [(ngModel)]="draft.from"></label>
              <label>To <input type="date" [(ngModel)]="draft.to"></label>
            </ng-container>

            <label *ngIf="options.canFilterEmployee">Employee
              <select [(ngModel)]="draft.employee">
                <option [ngValue]="''">All</option>
                <option *ngFor="let e of options.employees" [ngValue]="e.id">{{ e.name }}</option>
              </select>
            </label>

            <label>Lead source
              <select [(ngModel)]="draft.source">
                <option [ngValue]="''">All</option>
                <option *ngFor="let s of options.sources" [ngValue]="s">{{ s }}</option>
              </select>
            </label>

            <label>Lead status
              <select [(ngModel)]="draft.status">
                <option [ngValue]="''">All</option>
                <option *ngFor="let s of options.statuses" [ngValue]="s">{{ s }}</option>
              </select>
            </label>

            <label>Project
              <select [(ngModel)]="draft.project">
                <option [ngValue]="''">All</option>
                <option *ngFor="let p of options.projects" [ngValue]="p.id">{{ p.name }}</option>
              </select>
            </label>

            <label>Property type
              <select [(ngModel)]="draft.propertyType">
                <option [ngValue]="''">All</option>
                <option *ngFor="let t of options.propertyTypes" [ngValue]="t">{{ t }}</option>
              </select>
            </label>

            <label>Opportunity stage
              <select [(ngModel)]="draft.stage">
                <option [ngValue]="''">All</option>
                <option *ngFor="let s of options.stages" [ngValue]="s">{{ s }}</option>
              </select>
            </label>

          </div>
        </div>

        <div class="ed-footer">
          <button type="button" class="ed-btn" (click)="reset()">Reset</button>
          <button type="button" class="ed-btn" (click)="close()">Cancel</button>
          <button type="button" class="ed-btn pri" (click)="apply()" [disabled]="!options">Apply</button>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .ed-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 2000; display: flex; align-items: center; justify-content: center; }
    .ed-modal { background: #fff; color: #222; border-radius: 10px; width: 560px; max-width: 94vw; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
    .ed-header { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid #eee; }
    .ed-header h5 { margin: 0; }
    .ed-x { background: none; border: none; font-size: 24px; cursor: pointer; }
    .ed-body { padding: 16px 18px; overflow: auto; }
    .ed-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; }
    .ed-grid label { display: flex; flex-direction: column; font-size: 12px; font-weight: 600; gap: 4px; }
    .ed-grid select, .ed-grid input { padding: 7px 8px; border: 1px solid #ccc; border-radius: 6px; font-size: 13px; }
    .ed-msg { margin: 0 0 8px; font-size: 13px; }
    .ed-err { color: #c0392b; }
    .ed-footer { padding: 12px 18px; border-top: 1px solid #eee; display: flex; justify-content: flex-end; gap: 8px; }
    .ed-btn { padding: 7px 16px; border-radius: 6px; border: 1px solid #ccc; background: #fff; cursor: pointer; }
    .ed-btn.pri { background: #1f6feb; border-color: #1f6feb; color: #fff; }
    .ed-btn:disabled { opacity: .5; cursor: not-allowed; }
    @media (max-width: 560px) { .ed-grid { grid-template-columns: 1fr; } }
  `]
})
export class EditDashboard implements OnInit, OnDestroy {
  private filterService = inject(DashboardFilterService);
  private dashboardService = inject(DashboardService);

  open = false;
  loading = false;
  error = '';
  options: any = null;
  draft: DashboardFilters = {};

  private sub?: Subscription;

  ngOnInit(): void {
    this.sub = this.filterService.editorOpen$.subscribe(isOpen => {
      this.open = isOpen;
      if (isOpen) {
        this.draft = { preset: 'year', ...this.filterService.value };
        this.loadOptions();
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private loadOptions(): void {
    this.loading = true;
    this.error = '';
    this.dashboardService.getFilterOptions().subscribe({
      next: opts => {
        this.options = opts;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Filter options load nahi hue. Login/token aur backend check karo.';
      }
    });
  }

  apply(): void {
    this.filterService.apply(this.draft);
    this.close();
  }

  reset(): void {
    this.filterService.reset();
    this.close();
  }

  close(): void {
    this.filterService.closeEditor();
  }
}