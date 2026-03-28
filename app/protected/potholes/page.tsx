import { redirect } from 'next/navigation'

export default function ProtectedPotholesRedirectPage() {
  redirect('/admin/dashboard#admin-pothole-queue')
}
