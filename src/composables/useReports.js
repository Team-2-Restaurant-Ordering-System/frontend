import { ref } from 'vue'
import { CalendarDays, ShieldCheck, Users } from '@lucide/vue'

export function useReports(onExport = () => {}) {
  const reports = ref([
    { title: 'Weekly staff summary', period: 'This week', description: 'Team size, active accounts, and department breakdown.', icon: CalendarDays },
    { title: 'Monthly access review', period: 'This month', description: 'Current roles and permissions across your team.', icon: ShieldCheck },
    { title: 'Staff directory export', period: 'All staff', description: 'A spreadsheet-ready overview of your team members.', icon: Users },
  ])

  function exportReport(period, staff, activeStaffCount, roles) {
    const reportRows = [
      ['Restaurant staff report', period],
      ['Metric', 'Value'],
      ['Total staff', staff.length],
      ['Active staff', activeStaffCount],
      ['Departments', new Set(staff.map((member) => member.department)).size],
      ['Roles configured', roles.length],
    ]
    const csv = reportRows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `staff-report-${period.toLowerCase().replaceAll(' ', '-')}.csv`
    link.click()
    URL.revokeObjectURL(url)
    onExport(period)
  }

  return { reports, exportReport }
}