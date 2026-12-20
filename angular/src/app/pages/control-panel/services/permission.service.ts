
import { Injectable, inject } from '@angular/core';
import { AuthService } from '../../auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private authService = inject(AuthService);

  private readonly MODULE_TO_GROUP: Record<string, string> = {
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

  private readonly ACTION_MAP: Record<string, string> = {
    Edit: 'edit',
    Delete: 'delete',
    Transfer: 'assign',
    Export: 'export',
    Import: 'import',
    Create: 'create'
  };

  private readonly OTHER_TO_PREFIX: Record<string, string[]> = {
    Communication: ['comm'],
    'Attendance (Selfie)': ['dashboard.geo'],
    'API Configurations': ['control.setup'],
    Setup: ['control.setup'],
    'Data Security and Audit': ['control.security', 'control.audit'],
    'Control Panel': ['control']
  };

  get isOwner(): boolean {
    return !!this.authService.currentUserValue?.isOwner;
  }

  private get perms(): string[] {
    return this.authService.currentUserValue?.tabAccess || [];
  }

  /**
   * Exact permission:
   * has('data.leads.leads')
   *
   * Group permission:
   * has('data.leads')
   *
   * Action permission:
   * has('data.leads.leads#delete')
   */
  has(id: string): boolean {
    const user = this.authService.currentUserValue;

    if (!user || !id) return false;

    if (user.isOwner) return true;

    return this.perms.some((permission) => {
      if (permission === id) return true;

      // Group/parent access: feature or action permission.
      if (!id.includes('#')) {
        return (
          permission.startsWith(id + '.') ||
          permission.startsWith(id + '#')
        );
      }

      return false;
    });
  }

  hasAny(...ids: string[]): boolean {
    return ids.some((id) => this.has(id));
  }

  can(featureId: string, action?: string): boolean {
    return this.has(
      action ? `${featureId}#${action.toLowerCase()}` : featureId
    );
  }

  hasModuleAny(moduleId: string): boolean {
    return this.has(moduleId);
  }

  private groupHasAction(group: string, action: string): boolean {
    if (this.isOwner) return true;

    return this.perms.some((permission) => {
      const [feature, permissionAction] = permission.split('#');

      return (
        feature.startsWith(group + '.') &&
        permissionAction === action
      );
    });
  }

  hasPermission(module: string, action: string): boolean {
    if (!this.authService.currentUserValue) return false;

    if (this.isOwner) return true;

    if (module === 'Other Permissions') {
      const prefixes = this.OTHER_TO_PREFIX[action];

      return prefixes ? this.hasAny(...prefixes) : false;
    }

    if (module === 'Marketing & Campaign Management') {
      return this.has('marketing');
    }

    const group = this.MODULE_TO_GROUP[module];

    if (!group) return false;

    if (action === 'View') {
      return this.has(group);
    }

    const mappedAction = this.ACTION_MAP[action];

    if (mappedAction) {
      return this.groupHasAction(group, mappedAction);
    }

    if (action === 'Add') {
      return (
        this.has(`${group}.create`) ||
        this.groupHasAction(group, 'create')
      );
    }

    // Other actions require at least feature access.
    return this.has(group);
  }

  hasModulePermission(module: string): boolean {
    return this.hasPermission(module, 'View');
  }
}
