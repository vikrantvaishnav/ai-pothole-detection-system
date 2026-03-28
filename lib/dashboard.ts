import type { PotholeRecord } from '@/lib/potholes'

export interface DashboardStats {
  totalReports: number
  openReports: number
  resolvedReports: number
  criticalReports: number
  highPriorityReports: number
  acknowledgedReports: number
  inProgressReports: number
  publicSubmissions: number
  totalEstimatedCost: number
  averagePriority: number
}

export function buildDashboardStats(
  potholes: PotholeRecord[],
): DashboardStats {
  const totalEstimatedCost = potholes.reduce((total, pothole) => {
    const cost = pothole.estimated_cost ?? pothole.cost_estimate ?? 0
    return total + cost
  }, 0)

  const totalPriority = potholes.reduce(
    (total, pothole) => total + pothole.priority_score,
    0,
  )

  return {
    totalReports: potholes.length,
    openReports: potholes.filter((pothole) => pothole.status !== 'resolved')
      .length,
    resolvedReports: potholes.filter(
      (pothole) => pothole.status === 'resolved',
    ).length,
    criticalReports: potholes.filter(
      (pothole) => pothole.severity === 'critical',
    ).length,
    highPriorityReports: potholes.filter(
      (pothole) =>
        pothole.severity === 'high' || pothole.severity === 'critical',
    ).length,
    acknowledgedReports: potholes.filter(
      (pothole) => pothole.status === 'acknowledged',
    ).length,
    inProgressReports: potholes.filter(
      (pothole) => pothole.status === 'in_progress',
    ).length,
    publicSubmissions: potholes.filter(
      (pothole) => pothole.is_public_submission,
    ).length,
    totalEstimatedCost,
    averagePriority:
      potholes.length > 0 ? Math.round(totalPriority / potholes.length) : 0,
  }
}
