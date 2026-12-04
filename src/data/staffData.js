export const initialStaff = [
  { id: 1, name: 'Olivia Bennett', email: 'olivia.bennett@savorytable.com', role: 'Floor Manager', department: 'Floor', status: 'Active', lastSeen: 'Just now', initials: 'OB', color: 'bg-rose-100 text-rose-700' },
  { id: 2, name: 'Noah Williams', email: 'noah.williams@savorytable.com', role: 'Head Chef', department: 'Kitchen', status: 'Active', lastSeen: '12 min ago', initials: 'NW', color: 'bg-amber-100 text-amber-700' },
  { id: 3, name: 'Ava Chen', email: 'ava.chen@savorytable.com', role: 'Server', department: 'Floor', status: 'Active', lastSeen: '28 min ago', initials: 'AC', color: 'bg-violet-100 text-violet-700' },
  { id: 4, name: 'Liam Patel', email: 'liam.patel@savorytable.com', role: 'Cashier', department: 'Front of house', status: 'On leave', lastSeen: 'Yesterday', initials: 'LP', color: 'bg-sky-100 text-sky-700' },
  { id: 5, name: 'Mia Thompson', email: 'mia.thompson@savorytable.com', role: 'Bartender', department: 'Bar', status: 'Active', lastSeen: '1 hr ago', initials: 'MT', color: 'bg-emerald-100 text-emerald-700' },
  { id: 6, name: 'Ethan Garcia', email: 'ethan.garcia@savorytable.com', role: 'Kitchen Assistant', department: 'Kitchen', status: 'Inactive', lastSeen: 'Nov 24, 2026', initials: 'EG', color: 'bg-orange-100 text-orange-700' },
]

export function getInitials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}