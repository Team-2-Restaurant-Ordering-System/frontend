export const initialNotifications = [
  { id: 1, title: 'New staff member invited', body: 'An invitation was sent to Jordan Lee.', time: '10 min ago', read: false, kind: 'Staff' },
  { id: 2, title: 'Weekly report is ready', body: 'Your restaurant performance summary is available.', time: '1 hr ago', read: false, kind: 'Reports' },
  { id: 3, title: 'Role permissions updated', body: 'Floor Manager permissions were updated by you.', time: 'Yesterday', read: true, kind: 'Security' },
]

export const initialAuditEvents = [
  { id: 1, actor: 'Marcus Vance', action: 'Signed in to admin portal', target: 'Admin portal', time: 'Today, 9:42 AM', category: 'Security' },
  { id: 2, actor: 'Olivia Bennett', action: 'Updated staff schedule', target: 'Week of Nov 30', time: 'Today, 9:18 AM', category: 'Staff' },
  { id: 3, actor: 'Marcus Vance', action: 'Viewed weekly sales report', target: 'Nov 16 – Nov 22', time: 'Today, 8:56 AM', category: 'Reports' },
  { id: 4, actor: 'Marcus Vance', action: 'Changed Server role permissions', target: 'Server role', time: 'Yesterday, 4:32 PM', category: 'Permissions' },
]