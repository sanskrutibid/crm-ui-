
/**
 * URL -> required permission mapping.
 * String or string[]: any one matching permission allows access.
 */

export type RouteNeed = string | string[];

const group = (prefix: string, ...leaves: string[]): string[] =>
  leaves.map((leaf) => `${prefix}.${leaf}`);

export const ROUTE_ACCESS: Record<string, RouteNeed> = {
  // ---- To-Do / Geo ----
  'open-tasks': 'dashboard.todo.open',
  'all-tasks': 'dashboard.todo.all',
  'add-task': ['dashboard.todo.open', 'dashboard.todo.all'],
  'time-line': 'dashboard.geo.timeline',
  'live-location': 'dashboard.geo.live',
  'route-for-today': 'dashboard.geo.route',
  attendance: group('dashboard.geo', 'timeline', 'live', 'route'),

  // ---- Contacts ----
  'create-contact': 'data.contacts.create',
  'edit-contact': 'data.contacts.all',
  'all-contacts': 'data.contacts.all',
  'todays-call': 'data.contacts.all',
  'all-prospects': 'data.contacts.all',
  backlog: 'data.contacts.all',
  'group-transfer': 'data.contacts.all#assign',
  'create-folder': 'data.contacts.all',
  'create-audience': 'data.contacts.all',
  'send-group-sms': 'data.contacts.all',
  'send-group-email': 'data.contacts.all',
  'group-delete': 'data.contacts.all#delete',
  'download-contacts': 'data.contacts.all#export',
  'import-contacts': 'data.contacts.all#import',
  'mark-dnd-numbers': 'data.contacts.all',
  'email-verification': 'data.contacts.all',
  'merge-contacts': 'data.contacts.all',

  // ---- Leads ----
  'create-leads': 'data.leads.leads#create',
  'my-leads': 'data.leads.leads',
  'todays-leads': 'data.leads.leads',
  'open-leads': 'data.leads.leads',
  'leadtodays-followups': 'data.leads.leads',
  'all-leads': 'data.leads.leads',
  'lead-backlog': 'data.leads.leads',
  'lead-calendar': 'data.leads.leads',
  convert: 'data.leads.leads',

  // ---- Opportunities ----
  'create-opportunities': 'data.opportunities.create',
  'edit-opportunities': [
    'data.opportunities.my',
    'data.opportunities.all',
    'data.opportunities.open'
  ],
  'my-opportunities': 'data.opportunities.my',
  'today-followups-opp': 'data.opportunities.today',
  'open-opp': 'data.opportunities.open',
  'all-opp': 'data.opportunities.all',
  'opp-backlog': 'data.opportunities.backlog',
  'opp-calendar': 'data.opportunities.calendar',
  'group-transfer-opp': 'data.opportunities.all#assign',
  'create-folder-opp': 'data.opportunities.all',

  // ---- Properties ----
  'create-property': 'data.properties.create',
  'edit-property': [
    'data.properties.my',
    'data.properties.all',
    'data.properties.available'
  ],
  'property-details': group(
    'data.properties',
    'my',
    'all',
    'available',
    'followup',
    'today',
    'backlog'
  ),
  'my-properties': 'data.properties.my',
  'property-todayfollowups': 'data.properties.today',
  'available-properties': 'data.properties.available',
  'available-property': 'data.properties.available',
  'all-properties': 'data.properties.all',
  'all-property': 'data.properties.all',
  'followups-properties': 'data.properties.followup',
  'follow-ups-property': 'data.properties.followup',
  'property-backlog': 'data.properties.backlog',
  'property-transfer': 'data.properties.all#assign',
  'property-folder': 'data.properties.all',
  'action-create-audience': 'data.properties.all',
  'property-download-action': 'data.properties.all#export',

  // ---- Projects ----
  'create-project': 'data.projects.create',
  'available-projects': 'data.projects.available',
  'available-project': 'data.projects.available',
  'all-projects': 'data.projects.all',
  'all-project': 'data.projects.all',
  'rera-projects': group('data.projects', 'rerahira', 'rera', 'hira'),
  'rera-project': group('data.projects', 'rerahira', 'rera', 'hira'),

  // ---- Site Visits ----
  'create-visit': 'data.sitevisit.create',
  'edit-visit': 'data.sitevisit.all',
  'all-visits': 'data.sitevisit.all',

  // ---- Marketing ----
  'create-template': 'marketing.templates.create',
  'all-templates': 'marketing.templates.all',
  'all-audience': 'marketing.campaigns.audience',
  'add-campaign': 'marketing.campaigns.all',
  'all-campaigns': 'marketing.campaigns.all',
  'all-campaign': 'marketing.campaigns.all',

  // ---- Office ----
  'sold-agreement': 'office.agreements.sold',
  'create-sale-agreement': 'office.agreements.sold',
  'rent-agreement': 'office.agreements.rent',
  'create-rent-agreement': 'office.agreements.rent',
  createdocument: 'office.documents.create',
  'all-documents': 'office.documents.all',
  'legal-documents': 'office.documents.legal',
  reports: 'office.reports.reports',

  // ---- Communication ----
  'compose-mail': 'comm.mailbox.compose',
  'scheduled-mails': 'comm.mailbox.schedule',
  'mail-delivery-reports': 'comm.mailbox.delivered',
  'send-sms': 'comm.messages.send',
  'scheduled-sms': 'comm.messages.schedule',
  'delivery-reports': 'comm.messages.delivered',
  'sms-delivery-reports': 'comm.messages.delivered',

  // ---- Control Panel ----
  roles: 'control.security.rbac',
  'create-role': 'control.security.rbac',
  databackup: 'control.security.backup',
  'active-sessions': 'control.security.sessions',
  'login-history': 'control.audit.log',
  branches: 'control.setup.branches',
  sources: 'control.setup.sources',
  integration: group('control.setup', 'branches', 'sources'),
  integrations: group('control.setup', 'branches', 'sources'),
  'lead-routing': group('control.setup', 'branches', 'sources'),
  webhook: group('control.setup', 'branches', 'sources'),
  'webhook-api': group('control.setup', 'branches', 'sources'),

  // ---- Administrator ----
  'admin-dashboard': 'admin.dashboard',
  'administrator/dashboard': 'admin.dashboard',
  'administrator/employees': 'admin.employee',
  'administrator/empattendance': 'admin.attendance',
  'administrator/attendance': 'admin.attendance',
  'administrator/leave': 'admin.leave',
  'administrator/payroll': 'admin.payroll',
  'administrator/documents': 'admin.document',
  'administrator/assets': 'admin.assist',
  'administrator/holidays': 'admin.holidays'
};

/**
 * URL se required permission return karta hai.
 * Query params, hash aur leading/trailing slash ignore hote hain.
 */
export function permissionForUrl(url: string): string[] | null {
  if (!url) return null;

  const path = url
    .split('?')[0]
    .split('#')[0]
    .replace(/^\/+|\/+$/g, '');

  if (!path) return null;

  const segments = path.split('/');

  // Longest matching route first.
  for (let n = Math.min(segments.length, 2); n >= 1; n--) {
    const key = segments.slice(0, n).join('/');
    const need = ROUTE_ACCESS[key];

    if (need) {
      return Array.isArray(need) ? need : [need];
    }
  }

  return null;
}
