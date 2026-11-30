import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { HospitalDetail } from '../types/api';
import { formatUpdatedAt, StatusIndicator } from './StatusIndicator';

interface HospitalDetailDrawerProps {
  hospitalId: number | null;
  onClose: () => void;
}

export function HospitalDetailDrawer({
  hospitalId,
  onClose,
}: HospitalDetailDrawerProps) {
  const [hospital, setHospital] = useState<HospitalDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hospitalId == null) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hospitalId, onClose]);

  useEffect(() => {
    if (hospitalId == null) {
      setHospital(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    apiClient
      .getHospitalById(hospitalId)
      .then((data) => {
        if (!cancelled) {
          setHospital(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load hospital details.'
          );
          setHospital(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hospitalId]);

  if (hospitalId == null) return null;

  const availabilityList = Array.isArray(hospital?.availability)
    ? hospital.availability
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hospital-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            {hospital && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                <span>Verified Hospital</span>
              </p>
            )}
            <h2
              id="hospital-drawer-title"
              className="mt-1 font-display text-xl font-semibold text-slate-900"
            >
              {loading
                ? 'Loading hospital details...'
                : hospital
                  ? hospital.name
                  : 'Hospital Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hospital details"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            </div>
          )}

          {!loading && error && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-medium">Could not load hospital details</p>
                <p className="mt-1 text-xs text-amber-900">{error}</p>
              </div>
            </div>
          )}

          {!loading && hospital && (
            <div className="space-y-8">
              <section className="space-y-4 border-b border-slate-200 pb-6">
                <div className="flex items-start gap-2.5 text-base text-slate-800">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
                  <span>
                    {hospital.address}
                    {hospital.lga ? `, ${hospital.lga}` : ''}, {hospital.state}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {hospital.phone && (
                    <a
                      href={`tel:${hospital.phone}`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap"
                    >
                      <Phone className="h-4 w-4" />
                      <span className="font-mono tabular-nums">
                        Call {hospital.phone}
                      </span>
                    </a>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${hospital.lat},${hospital.lng}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <span>Get Directions</span>
                    <ExternalLink className="h-4 w-4 text-slate-500" />
                  </a>
                </div>
              </section>

              <section>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Equipment at This Hospital
                  </h3>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {availabilityList.length} items listed
                  </span>
                </div>

                {availabilityList.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                    This hospital has not reported equipment availability yet.
                    Please call them directly to ask.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                        <tr>
                          <th className="px-4 py-3">Equipment</th>
                          <th className="px-4 py-3">Availability</th>
                          <th className="px-4 py-3 text-right">Units</th>
                          <th className="px-4 py-3 text-right">Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {availabilityList.map((row) => {
                          const ageHours =
                            (Date.now() - new Date(row.updatedAt).getTime()) /
                            36e5;
                          const isStale = ageHours > 24;
                          return (
                            <tr key={row.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3.5">
                                <div className="font-medium text-slate-900">
                                  {row.equipment.name}
                                </div>
                                {row.equipment.category && (
                                  <div className="text-xs text-slate-500">
                                    {row.equipment.category}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusIndicator
                                  status={row.status}
                                  isStale={isStale}
                                />
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-slate-900 tabular-nums">
                                {row.quantity ?? '—'}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                                {formatUpdatedAt(row.updatedAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
