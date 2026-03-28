'use client'

import { EnhancedReportForm } from '@/components/enhanced-report-form'
import { PublicNavbar } from '@/components/public-navbar'

export function ReportPageShell() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <PublicNavbar currentPage="report" />
      <div className="px-4 py-10 md:px-6">
        <EnhancedReportForm />
      </div>
    </div>
  )
}
