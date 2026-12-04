export const initialRoles = [
  { name: 'Administrator', members: 2, summary: 'Full access to all restaurant settings and data', permissions: { 'View reports': true, 'Manage staff': true, 'Manage menu': true, 'Manage payments': true, 'View audit logs': true } },
  { name: 'Floor Manager', members: 3, summary: 'Oversee service, staff shifts, and floor operations', permissions: { 'View reports': true, 'Manage staff': true, 'Manage menu': false, 'Manage payments': true, 'View audit logs': false } },
  { name: 'Server', members: 8, summary: 'Manage tables, orders, and guest requests', permissions: { 'View reports': false, 'Manage staff': false, 'Manage menu': false, 'Manage payments': false, 'View audit logs': false } },
  { name: 'Cashier', members: 2, summary: 'Process guest payments and review transactions', permissions: { 'View reports': false, 'Manage staff': false, 'Manage menu': false, 'Manage payments': true, 'View audit logs': false } },
  { name: 'Kitchen Staff', members: 5, summary: 'View and update kitchen order progress', permissions: { 'View reports': false, 'Manage staff': false, 'Manage menu': false, 'Manage payments': false, 'View audit logs': false } },
]

export const permissionNames = ['View reports', 'Manage staff', 'Manage menu', 'Manage payments', 'View audit logs']