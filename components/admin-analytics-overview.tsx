import { Card } from '@/components/ui/card'
import { buildDashboardStats } from '@/lib/dashboard'
import type { PotholeRecord } from '@/lib/potholes'

interface AdminAnalyticsOverviewProps {
  potholes: PotholeRecord[]
}

function formatPercentage(count: number, total: number) {
  if (total === 0) {
    return '0.0'
  }

  return ((count / total) * 100).toFixed(1)
}

export function AdminAnalyticsOverview({
  potholes,
}: AdminAnalyticsOverviewProps) {
  const stats = buildDashboardStats(potholes)
  const total = potholes.length
  const resolutionRate = formatPercentage(stats.resolvedReports, total)

  const statusBreakdown = [
    {
      label: 'Reported',
      value: potholes.filter((pothole) => pothole.status === 'reported').length,
      color: 'bg-slate-300',
    },
    {
      label: 'Acknowledged',
      value: potholes.filter((pothole) => pothole.status === 'acknowledged')
        .length,
      color: 'bg-amber-300',
    },
    {
      label: 'In progress',
      value: potholes.filter((pothole) => pothole.status === 'in_progress')
        .length,
      color: 'bg-blue-300',
    },
    {
      label: 'Resolved',
      value: potholes.filter((pothole) => pothole.status === 'resolved').length,
      color: 'bg-emerald-300',
    },
  ]

  const severityBreakdown = [
    {
      label: 'Low',
      value: potholes.filter((pothole) => pothole.severity === 'low').length,
      color: 'bg-sky-300',
    },
    {
      label: 'Medium',
      value: potholes.filter((pothole) => pothole.severity === 'medium').length,
      color: 'bg-yellow-300',
    },
    {
      label: 'High',
      value: potholes.filter((pothole) => pothole.severity === 'high').length,
      color: 'bg-orange-300',
    },
    {
      label: 'Critical',
      value: potholes.filter((pothole) => pothole.severity === 'critical')
        .length,
      color: 'bg-red-300',
    },
  ]

  return (
    <section id="admin-analytics" className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
          Analytics center
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-950">
          Admin reporting insights
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Monitor completion trends, queue mix, and severity distribution
          without leaving the admin command surface.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Total reports</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{total}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Resolution rate</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {resolutionRate}%
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Open queue</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {stats.openReports}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">High + critical</p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {stats.highPriorityReports}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-950">
            Status distribution
          </h3>
          <div className="mt-5 space-y-4">
            {statusBreakdown.map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="text-slate-500">
                    {item.value} ({formatPercentage(item.value, total)}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-2 rounded-full ${item.color}`}
                    style={{
                      width: `${total > 0 ? (item.value / total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-950">
            Severity distribution
          </h3>
          <div className="mt-5 space-y-4">
            {severityBreakdown.map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="text-slate-500">
                    {item.value} ({formatPercentage(item.value, total)}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-2 rounded-full ${item.color}`}
                    style={{
                      width: `${total > 0 ? (item.value / total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-bold text-slate-950">Detailed breakdown</h3>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 text-left">Metric</th>
                <th className="py-2 text-right">Count</th>
                <th className="py-2 text-right">Percentage</th>
              </tr>
            </thead>
            <tbody className="text-slate-800">
              <tr className="border-b border-slate-100">
                <td className="py-3">Total reports</td>
                <td className="py-3 text-right">{total}</td>
                <td className="py-3 text-right">100%</td>
              </tr>
              {statusBreakdown.map((item) => (
                <tr key={item.label} className="border-b border-slate-100">
                  <td className="py-3">{item.label}</td>
                  <td className="py-3 text-right">{item.value}</td>
                  <td className="py-3 text-right">
                    {formatPercentage(item.value, total)}%
                  </td>
                </tr>
              ))}
              {severityBreakdown.map((item) => (
                <tr key={item.label} className="border-b border-slate-100">
                  <td className="py-3">{item.label} severity</td>
                  <td className="py-3 text-right">{item.value}</td>
                  <td className="py-3 text-right">
                    {formatPercentage(item.value, total)}%
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-3">Public submissions</td>
                <td className="py-3 text-right">{stats.publicSubmissions}</td>
                <td className="py-3 text-right">
                  {formatPercentage(stats.publicSubmissions, total)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  )
}
