import { ReportPageShell } from '@/components/report-page-shell'

export const metadata = {
  title: 'Report a Pothole - PotholeFix Pro',
  description:
    'Report a pothole in your area with photo, location, and AI-powered severity detection',
}

export default function ProtectedReportPage() {
  return <ReportPageShell />
}
