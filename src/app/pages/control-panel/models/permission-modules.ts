/**
 * Permission screen ke modules / sub-modules (backend ke PERMISSION_MODULES se same).
 * Sub-module ka id "<module>.<sub>" hota hai, e.g. "data.leads".
 */
export interface PermissionSub {
  id: string;
  name: string;
}

export interface PermissionModule {
  id: string;
  name: string;
  icon: string; // FontAwesome class
  subs: PermissionSub[];
}

const sub = (mod: string, key: string, name: string): PermissionSub => ({
  id: `${mod}.${key}`,
  name,
});

export const PERMISSION_MODULES: PermissionModule[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    icon: 'fa-table-cells-large',
    subs: [
      sub('dashboard', 'home', 'Dashboard Home'),
      sub('dashboard', 'todo', 'To-Do List'),
      sub('dashboard', 'geo', 'Geolocation'),
    ],
  },
  {
    id: 'data',
    name: 'Data Management',
    icon: 'fa-database',
    subs: [
      sub('data', 'contacts', 'Contacts'),
      sub('data', 'leads', 'Leads'),
      sub('data', 'opportunities', 'Opportunities'),
      sub('data', 'properties', 'Properties'),
      sub('data', 'projects', 'Projects'),
      sub('data', 'sitevisit', 'Site Visit'),
    ],
  },
  {
    id: 'marketing',
    name: 'Marketing & Campaign',
    icon: 'fa-bullhorn',
    subs: [
      sub('marketing', 'templates', 'Templates'),
      sub('marketing', 'campaigns', 'Campaigns'),
    ],
  },
  {
    id: 'office',
    name: 'Office Operations',
    icon: 'fa-briefcase',
    subs: [
      sub('office', 'agreements', 'Agreements'),
      sub('office', 'documents', 'Documents'),
      sub('office', 'reports', 'Reports'),
    ],
  },
  {
    id: 'comm',
    name: 'Communication',
    icon: 'fa-comments',
    subs: [
      sub('comm', 'mailbox', 'Mailbox'),
      sub('comm', 'messages', 'Messages'),
    ],
  },
  {
    id: 'control',
    name: 'Control Panel',
    icon: 'fa-sliders',
    subs: [
      sub('control', 'security', 'Data Security & Audit'),
      sub('control', 'setup', 'Setup'),
    ],
  },
  {
    id: 'admin',
    name: 'Administrator',
    icon: 'fa-user-shield',
    subs: [
      sub('admin', 'dashboard', 'Dashboard'),
      sub('admin', 'employee', 'Employee'),
      sub('admin', 'attendance', 'Attendance'),
      sub('admin', 'leave', 'Leave'),
      sub('admin', 'payroll', 'Payroll'),
      sub('admin', 'document', 'Document'),
      sub('admin', 'assist', 'Assets'),
      sub('admin', 'holidays', 'Holidays'),
    ],
  },
];

export const ALL_PERMISSION_IDS: string[] = PERMISSION_MODULES.flatMap((m) =>
  m.subs.map((s) => s.id),
);

/**
 * URL -> kaunsa sub-module chahiye.
 * Jo path yahan nahi hai (dashboard, change-password, google-*, smtp-settings,
 * advanced-search, search-result) wo sabko khule rehte hain.
 * Naya page add karo to sirf yahan ek line jodni hai.
 * Lamba prefix pehle match hota hai (administrator/employees > administrator).
 */
export const ROUTE_ACCESS: Record<string, string> = {
  // ---- Dashboard ----
  'open-tasks': 'dashboard.todo.open',
  'all-tasks': 'dashboard.todo.all',
  'add-task': 'dashboard.todo',
  'time-line': 'dashboard.geo.timeline',
  'route-for-today': 'dashboard.geo.route',
  'live-location': 'dashboard.geo.live',
  'attendance': 'dashboard.geo',

  // ---- Data Management: Contacts ----
  'create-contact': 'data.contacts.create',
  'edit-contact': 'data.contacts.all',
  'all-contacts': 'data.contacts.all',
  'todays-call': 'data.contacts',
  'all-prospects': 'data.contacts',
  'backlog': 'data.contacts',
  'group-transfer': 'data.contacts',
  'create-folder': 'data.contacts',
  'create-audience': 'data.contacts',
  'send-group-sms': 'data.contacts',
  'send-group-email': 'data.contacts',
  'group-delete': 'data.contacts',
  'download-contacts': 'data.contacts',
  'import-contacts': 'data.contacts',
  'mark-dnd-numbers': 'data.contacts',
  'email-verification': 'data.contacts',
  'merge-contacts': 'data.contacts',

  // ---- Data Management: Leads ----
  'leads-dashboard': 'data.leads.leads',
  'create-leads': 'data.leads',
  'my-leads': 'data.leads',
  'todays-leads': 'data.leads',
  'open-leads': 'data.leads',
  'leadtodays-followups': 'data.leads',
  'all-leads': 'data.leads',
  'lead-backlog': 'data.leads',
  'lead-calendar': 'data.leads',
  'convert': 'data.leads',

  // ---- Data Management: Opportunities ----
  'create-opportunities': 'data.opportunities.create',
  'edit-opportunities': 'data.opportunities',
  'my-opportunities': 'data.opportunities.my',
  'open-opp': 'data.opportunities.open',
  'all-opp': 'data.opportunities.all',
  'opp-backlog': 'data.opportunities.backlog',
  'opp-calendar': 'data.opportunities.calendar',
  'today-followups-opp': 'data.opportunities.today',
  'group-transfer-opp': 'data.opportunities',
  'create-folder-opp': 'data.opportunities',

  // ---- Data Management: Properties ----
  'create-property': 'data.properties.create',
  'edit-property': 'data.properties',
  'property-details': 'data.properties',
  'my-properties': 'data.properties.my',
  'property-todayfollowups': 'data.properties.today',
  'available-properties': 'data.properties.available',
  'available-property': 'data.properties',
  'all-properties': 'data.properties.all',
  'all-property': 'data.properties',
  'followups-properties': 'data.properties.followup',
  'follow-ups-property': 'data.properties',
  'property-backlog': 'data.properties.backlog',
  'property-transfer': 'data.properties',
  'property-folder': 'data.properties',
  'action-create-audience': 'data.properties',
  'property-download-action': 'data.properties',

  // ---- Data Management: Projects ----
  'create-project': 'data.projects.create',
  'available-projects': 'data.projects.available',
  'available-project': 'data.projects',
  'all-projects': 'data.projects.all',
  'all-project': 'data.projects',
  'rera-projects': 'data.projects.rera|data.projects.hira|data.projects.rerahira',
  'rera-project': 'data.projects',

  // ---- Data Management: Site Visit ----
  'create-visit': 'data.sitevisit.create',
  'edit-visit': 'data.sitevisit',
  'all-visits': 'data.sitevisit.all',

  // ---- Marketing & Campaign ----
  'create-template': 'marketing.templates.create',
  'all-templates': 'marketing.templates.all',
  'all-campaigns': 'marketing.campaigns.all',
  'all-campaign': 'marketing.campaigns',
  'all-audience': 'marketing.campaigns.audience',
  'add-campaign': 'marketing.campaigns',

  // ---- Office Operations ----
  'sold-agreement': 'office.agreements.sold',
  'create-sale-agreement': 'office.agreements',
  'create-rent-agreement': 'office.agreements',
  'rent-agreement': 'office.agreements.rent',
  'createdocument': 'office.documents.create',
  'all-documents': 'office.documents.all',
  'legal-documents': 'office.documents.legal',
  'reports': 'office.reports.reports',

  // ---- Communication ----
  'compose-mail': 'comm.mailbox.compose',
  'scheduled-mails': 'comm.mailbox.schedule',
  'mail-delivery-reports': 'comm.mailbox.delivered',
  'send-sms': 'comm.messages.send',
  'scheduled-sms': 'comm.messages.schedule',
  'delivery-reports': 'comm.messages.delivered',
  'sms-delivery-reports': 'comm.messages',

  // ---- Control Panel ----
  'roles': 'control.security.rbac',
  'create-role': 'control.security',
  'databackup': 'control.security.backup',
  'active-sessions': 'control.security.sessions',
  'login-history': 'control.audit.log',
  'branches': 'control.setup.branches',
  'sources': 'control.setup.sources',
  'integration': 'control.setup',
  'integrations': 'control.setup',
  'lead-routing': 'control.setup',
  'webhook': 'control.setup',
  'webhook-api': 'control.setup',

  // ---- Administrator ----
  'admin-dashboard': 'admin.dashboard',
  'administrator/dashboard': 'admin.dashboard',
  'administrator/employees': 'admin.employee',
  'administrator/empattendance': 'admin.attendance',
  'administrator/leave': 'admin.leave',
  'administrator/payroll': 'admin.payroll',
  'administrator/documents': 'admin.document',
  'administrator/assets': 'admin.assist',
  'administrator/holidays': 'admin.holidays',
};

/** URL se sub-module id nikalta hai. null = koi permission nahi chahiye. */
export function permissionForUrl(url: string): string | null {
  const path = (url || '')
    .split('?')[0]
    .split('#')[0]
    .replace(/^\/+|\/+$/g, '');
  if (!path) return null;

  const segments = path.split('/');
  for (let n = Math.min(segments.length, 2); n >= 1; n--) {
    const key = segments.slice(0, n).join('/');
    if (ROUTE_ACCESS[key]) return ROUTE_ACCESS[key];
  }
  return null;
}
