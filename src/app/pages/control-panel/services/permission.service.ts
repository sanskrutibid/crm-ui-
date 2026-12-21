import { Injectable, inject } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { PERMISSION_MODULES } from '../models/permission-modules';

/**
 * Owner jise jo sub-module (e.g. "data.leads") deta hai wahi employee ko dikhta hai.
 * Owner ko sab kuch allow hai. Data backend se login par / header load par aata hai.
 */
@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private authService = inject(AuthService);

  // Purane role-based module names -> naya sub-module id
  private readonly MODULE_TO_ID: Record<string, string> = {
    'Task Management': 'dashboard.todo',
    'Contact Management': 'data.contacts',
    'Lead Management': 'data.leads',
    'Opportunity Management': 'data.opportunities',
    'Property Management': 'data.properties',
    'Project Management': 'data.projects',
    'Site Visits': 'data.sitevisit',
    'Agreement Management': 'office.agreements',
    'Document Management': 'office.documents',
    'Report Management': 'office.reports'
  };

  // 'Other Permissions' ke actions -> naye sub-module ids (koi bhi ek mila to allow)
  private readonly OTHER_TO_IDS: Record<string, string[]> = {
    'Communication': ['comm.mailbox', 'comm.messages'],
    'Attendance (Selfie)': ['dashboard.geo'],
    'API Configurations': ['control.setup'],
    'Setup': ['control.setup'],
    'Data Security and Audit': ['control.security', 'control.audit'],
    'Control Panel': ['control.security', 'control.audit', 'control.setup']
  };

  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  /** Ek sub-module ka access, e.g. has('data.leads') */
  has(id: string): boolean {
    const user = this.authService.currentUserValue;
    if (!user) return false;
    if (user.isOwner) return true;
    // 'a|b' = inme se koi ek
    return id.split('|').some((x) => (user.tabAccess || []).includes(x));
  }

  /** Sub-modules mein se koi ek bhi mila ho to true */
  hasAny(...ids: string[]): boolean {
    return ids.some((id) => this.has(id));
  }

  /** Poore module (e.g. 'admin', 'control') ke kisi bhi sub-module ka access */
  hasModuleAny(moduleId: string): boolean {
    const mod = PERMISSION_MODULES.find((m) => m.id === moduleId);
    return !!mod && mod.subs.some((s) => this.has(s.id));
  }

  /** Purane templates ke liye: hasPermission('Lead Management', 'View') */
  hasPermission(module: string, action: string): boolean {
    if (!this.authService.currentUserValue) return false;

    if (module === 'Other Permissions') {
      const ids = this.OTHER_TO_IDS[action];
      return ids ? this.hasAny(...ids) : true; // baaki actions pehle jaise
    }

    if (module === 'Marketing & Campaign Management') {
      return action === 'Marketing & Campaign'
        ? this.has('marketing.campaigns')
        : this.hasAny('marketing.templates', 'marketing.campaigns');
    }

    const id = this.MODULE_TO_ID[module];
    return id ? this.has(id) : true;
  }

  /** Purane templates ke liye: hasModulePermission('Lead Management') */
  hasModulePermission(module: string): boolean {
    return this.hasPermission(module, 'View');
  }
}
