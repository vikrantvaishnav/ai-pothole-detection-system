'use client'

import { Pothole } from '@/lib/services/pothole'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'

interface PotholeCardProps {
  pothole: Pothole
}

export function PotholeCard({ pothole }: PotholeCardProps) {
  const severityColor =
    pothole.severity === 'critical'
      ? 'bg-red-100 text-red-800'
      : pothole.severity === 'high'
        ? 'bg-orange-100 text-orange-800'
        : pothole.severity === 'medium'
          ? 'bg-yellow-100 text-yellow-800'
          : 'bg-blue-100 text-blue-800'

  const statusColor =
    pothole.status === 'resolved'
      ? 'bg-green-100 text-green-800'
      : pothole.status === 'in_progress'
        ? 'bg-blue-100 text-blue-800'
      : pothole.status === 'acknowledged'
          ? 'bg-purple-100 text-purple-800'
          : 'bg-gray-100 text-gray-800'

  return (
    <Link href={`/protected/potholes/${pothole.id}`}>
      <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer">
        <div className="space-y-3">
          <div className="flex justify-between items-start gap-2">
            <h3 className="font-semibold text-sm line-clamp-2">
              {pothole.description}
            </h3>
            <Badge className={severityColor}>
              {pothole.severity_label}
            </Badge>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Badge className={statusColor}>{pothole.status_label}</Badge>
            <Badge variant="secondary">
              Priority: {pothole.priority_score}
            </Badge>
          </div>

          <div className="text-xs text-muted-foreground">
            <p>
              Location:{' '}
              {pothole.latitude.toFixed(4)}, {pothole.longitude.toFixed(4)}
            </p>
            <p>{new Date(pothole.created_at).toLocaleDateString()}</p>
          </div>

          {pothole.image_url && (
            <div className="relative h-32 w-full rounded-md overflow-hidden bg-muted">
              <img
                src={pothole.image_url}
                alt="Pothole"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </Card>
    </Link>
  )
}
