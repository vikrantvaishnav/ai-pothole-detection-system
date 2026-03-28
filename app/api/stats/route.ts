import {
  countPotholeUpdates,
  listPotholeDocuments,
} from '@/lib/atlas/database'
import { NextResponse } from 'next/server'
import { normalizePotholeList } from '@/lib/potholes'

export async function GET() {
  const [potholes, updateCount] = await Promise.all([
    listPotholeDocuments(),
    countPotholeUpdates(),
  ])

  const normalizedPotholes = normalizePotholeList(potholes)

  const stats = {
    potholes: {
      total: normalizedPotholes.length,
      byStatus: {
        reported: normalizedPotholes.filter((p) => p.status === 'reported')
          .length,
        acknowledged: normalizedPotholes.filter(
          (p) => p.status === 'acknowledged',
        ).length,
        inProgress: normalizedPotholes.filter(
          (p) => p.status === 'in_progress',
        ).length,
        resolved: normalizedPotholes.filter((p) => p.status === 'resolved')
          .length,
      },
      bySeverity: {
        low: normalizedPotholes.filter((p) => p.severity === 'low').length,
        medium: normalizedPotholes.filter((p) => p.severity === 'medium')
          .length,
        high: normalizedPotholes.filter(
          (p) => p.severity === 'high' || p.severity === 'critical',
        ).length,
      },
      averagePriority:
        normalizedPotholes.length > 0
          ? (
              normalizedPotholes.reduce(
                (sum, p) => sum + (p.priority_score || 0),
                0
              ) / normalizedPotholes.length
            ).toFixed(2)
          : 0,
    },
    updates: {
      total: updateCount,
    },
  }

  return NextResponse.json(stats)
}
