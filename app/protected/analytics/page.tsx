import { redirect } from 'next/navigation'

export default function ProtectedAnalyticsRedirectPage() {
  redirect('/admin/dashboard#admin-analytics')
}
