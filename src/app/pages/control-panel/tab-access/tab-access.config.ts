export interface TabItem { key: string; label: string; routes: string[]; }
export interface TabGroup { name: string; tabs: TabItem[]; }

// Naya page banao to uska route yahan kisi tab mai add karo
export const TAB_GROUPS: TabGroup[] = [
  { name: 'Dashboard', tabs: [
    { key: 'todo', label: 'To Do List', routes: ['/open-tasks', '/all-tasks', '/add-task'] },
    { key: 'geo', label: 'Geo Location', routes: ['/time-line', '/live-location', '/route-for-today'] },
  ] },
  { name: 'Data Management', tabs: [
    { key: 'contacts', label: 'Contacts', routes: ['/create-contact', '/edit-contact', '/all-contacts', '/group-transfer', '/advanced-search', '/create-folder', '/convert', '/create-audience', '/send-group-sms', '/send-group-email', '/group-delete', '/download-contacts', '/import-contacts', '/mark-dnd-numbers', '/email-verification', '/merge-contacts', '/action-create-audience'] },
    { key: 'prospects', label: 'Prospects', routes: ['/todays-call', '/all-prospects', '/backlog'] },
    { key: 'leads', label: 'Leads', routes: ['/create-leads', '/my-leads', '/todays-leads', '/open-leads', '/leadtodays-followups', '/all-leads', '/lead-backlog', '/lead-calendar'] },
    { key: 'opportunities', label: 'Opportunities', routes: ['/create-opportunities', '/edit-opportunities', '/my-opportunities', '/open-opp', '/all-opp', '/opp-backlog', '/opp-calendar', '/today-followups-opp', '/group-transfer-opp', '/create-folder-opp'] },
    { key: 'properties', label: 'Properties', routes: ['/create-property', '/edit-property', '/property-details', '/my-properties', '/property-todayfollowups', '/available-properties', '/all-properties', '/followups-properties', '/property-backlog', '/property-transfer', '/property-folder', '/property-download-action', '/available-property', '/all-property', '/follow-ups-property'] },
    { key: 'projects', label: 'Projects', routes: ['/create-project', '/available-projects', '/all-projects', '/rera-projects', '/available-project', '/all-project', '/rera-project'] },
    { key: 'visits', label: 'Site Visits', routes: ['/create-visit', '/edit-visit', '/all-visits'] },
  ] },
  { name: 'Marketing & Campaign', tabs: [
    { key: 'templates', label: 'Templates', routes: ['/create-template', '/all-templates'] },
    { key: 'campaigns', label: 'Campaigns', routes: ['/all-campaigns', '/all-audience', '/add-campaign'] },
  ] },
  { name: 'Office Operations', tabs: [
    { key: 'agreements', label: 'Agreements', routes: ['/sold-agreement', '/rent-agreement', '/create-sale-agreement', '/create-rent-agreement'] },
    { key: 'documents', label: 'Documents', routes: ['/createdocument', '/all-documents', '/legal-documents'] },
    { key: 'reports', label: 'Reports', routes: ['/reports'] },
  ] },
  { name: 'Communication', tabs: [
    { key: 'mailbox', label: 'Mailbox', routes: ['/compose-mail', '/scheduled-mails', '/mail-delivery-reports'] },
    { key: 'messages', label: 'Messages', routes: ['/send-sms', '/scheduled-sms', '/delivery-reports'] },
  ] },
  { name: 'Control Panel', tabs: [
    { key: 'api', label: 'API Configurations', routes: ['/integration', '/lead-routing', '/webhook'] },
    { key: 'security', label: 'Data Security & Audit', routes: ['/roles', '/create-role', '/databackup', '/active-sessions', '/login-history'] },
    { key: 'setup', label: 'Setup', routes: ['/branches', '/sources'] },
  ] },
  { name: 'Administrator', tabs: [
    { key: 'admin-dashboard', label: 'Admin Dashboard', routes: ['/admin-dashboard', '/administrator/dashboard'] },
    { key: 'employees', label: 'Employees', routes: ['/administrator/employees'] },
    { key: 'attendance', label: 'Attendance', routes: ['/administrator/empattendance'] },
    { key: 'leave', label: 'Leave', routes: ['/administrator/leave'] },
    { key: 'payroll', label: 'Payroll', routes: ['/administrator/payroll'] },
    { key: 'admin-documents', label: 'Employee Documents', routes: ['/administrator/documents'] },
    { key: 'assets', label: 'Assets', routes: ['/administrator/assets'] },
    { key: 'holidays', label: 'Holidays', routes: ['/administrator/holidays'] },
  ] },
];

// Ye pages har login user ke liye khule rahenge
export const FREE_ROUTES = ['/dashboard', '/change-password', '/smtp-settings', '/google-calendar', '/google-callback', '/search-result', '/verify-email', '/login', '/signup'];