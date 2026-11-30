import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { AvailabilityStatus } from '../types/api';

export function StatusIndicator({
  status,
  isStale,
}: {
  status: AvailabilityStatus;
  isStale?: boolean;
}) {
  const config = {
    AVAILABLE: {
      icon: CheckCircle2,
      label: 'Available',
      colorClass: 'text-emerald-700',
    },
    LIMITED: {
      icon: AlertTriangle,
      label: 'Limited Stock',
      colorClass: 'text-amber-700',
    },
    UNAVAILABLE: {
      icon: XCircle,
      label: 'Unavailable',
      colorClass: 'text-red-700',
    },
  }[status];

  const Icon = config.icon;

  return (
    <div className="inline-flex items-center gap-3 text-sm font-medium whitespace-nowrap">
      <span className={`inline-flex items-center gap-1.5 ${config.colorClass}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{config.label}</span>
      </span>
      {isStale && (
        <span
          className="inline-flex items-center gap-1 text-xs font-normal text-amber-700"
          title="Stock data was last updated more than 24 hours ago"
        >
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Stale (&gt;24h)</span>
        </span>
      )}
    </div>
  );
}

export function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
