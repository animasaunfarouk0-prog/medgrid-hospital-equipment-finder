import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BedDouble,
  Compass,
  ExternalLink,
  HeartPulse,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Wind,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { SearchResultItem } from '../types/api';
import { formatUpdatedAt, StatusIndicator } from './StatusIndicator';

const EMERGENCY_BAY_IMAGE =
  '/src/assets/images/emergency_response_bay_1795811194119.jpg';
const DIAGNOSTIC_IMAGE =
  '/src/assets/images/clinical_imaging_suite_1795810299802.jpg';

const EMERGENCY_TRIAGE_CARDS = [
  {
    title: 'Oxygen & Breathing',
    subtitle: 'Concentrators, cylinders & respiratory support',
    query: 'Oxygen',
    icon: Wind,
  },
  {
    title: 'ICU & Ventilators',
    subtitle: 'Intensive care beds and mechanical breathing',
    query: 'Ventilator',
    icon: BedDouble,
  },
  {
    title: 'Cardiac Emergency',
    subtitle: 'Defibrillators for urgent heart resuscitation',
    query: 'Defibrillator',
    icon: HeartPulse,
  },
  {
    title: 'Dialysis & Newborn',
    subtitle: 'Renal dialysis units & neonatal incubators',
    query: 'Dialysis',
    icon: Activity,
  },
];

const QUICK_NEEDS = [
  { label: 'Oxygen Concentrator', query: 'Oxygen Concentrator' },
  { label: 'Oxygen Cylinder', query: 'Oxygen Cylinder' },
  { label: 'ICU Bed', query: 'ICU Bed' },
  { label: 'Ventilator', query: 'Ventilator' },
  { label: 'Defibrillator', query: 'Defibrillator' },
  { label: 'Dialysis Machine', query: 'Dialysis Machine' },
  { label: 'Neonatal Incubator', query: 'Neonatal Incubator' },
  { label: 'CT Scanner', query: 'CT Scanner' },
];

const STATE_OPTIONS = ['Lagos', 'FCT', 'Oyo', 'Rivers', 'Kano'];

const CITY_PRESETS = [
  { label: 'Ikeja, Lagos', lat: 6.6018, lng: 3.3515, state: 'Lagos' },
  { label: 'Abuja (Garki)', lat: 9.03, lng: 7.49, state: 'FCT' },
  { label: 'Ibadan, Oyo', lat: 7.3775, lng: 3.947, state: 'Oyo' },
  { label: 'Port Harcourt', lat: 4.8156, lng: 7.0498, state: 'Rivers' },
  { label: 'Kano', lat: 12.0022, lng: 8.592, state: 'Kano' },
];

interface SearchWorkspaceProps {
  initialEquipment?: string;
  locateTriggerCount: number;
  onSelectHospital: (hospitalId: number) => void;
}

export function SearchWorkspace({
  initialEquipment,
  locateTriggerCount,
  onSelectHospital,
}: SearchWorkspaceProps) {
  const [equipment, setEquipment] = useState(
    initialEquipment || 'Oxygen Concentrator'
  );
  const [stateFilter, setStateFilter] = useState('');
  const [useProximity, setUseProximity] = useState(false);
  const [latInput, setLatInput] = useState('6.5244');
  const [lngInput, setLngInput] = useState('3.3792');
  const [radiusKm, setRadiusKm] = useState('50');
  const [showLocationOptions, setShowLocationOptions] = useState(false);

  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [readinessFilter, setReadinessFilter] = useState<'all' | 'ready'>(
    'all'
  );
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [suiteImgFailed, setSuiteImgFailed] = useState(false);

  useEffect(() => {
    if (initialEquipment && initialEquipment.trim()) {
      setEquipment(initialEquipment);
      void runSearch({ overrideEquipment: initialEquipment });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEquipment]);

  useEffect(() => {
    if (locateTriggerCount > 0) {
      handleUseMyLocation(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locateTriggerCount]);

  async function runSearch(opts?: {
    overrideEquipment?: string;
    overrideLat?: number;
    overrideLng?: number;
    overrideState?: string;
    forceProximity?: boolean;
  }) {
    const queryEquipment = (opts?.overrideEquipment ?? equipment).trim();
    if (!queryEquipment) {
      setError('Please enter or select the emergency equipment needed.');
      return;
    }

    const activeProximity = opts?.forceProximity ?? useProximity;
    const activeState = opts?.overrideState ?? stateFilter;
    let lat: number | undefined;
    let lng: number | undefined;
    let parsedRadius: number | undefined;

    if (activeProximity) {
      lat = opts?.overrideLat ?? Number(latInput);
      lng = opts?.overrideLng ?? Number(lngInput);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setError('Please allow location access or choose a nearby city.');
        return;
      }
      parsedRadius = Number(radiusKm);
      if (!Number.isFinite(parsedRadius) || parsedRadius <= 0) {
        parsedRadius = 50;
      }
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setReadinessFilter('all');

    try {
      const response = await apiClient.searchEquipment({
        equipment: queryEquipment,
        state: activeState.trim() || undefined,
        lat,
        lng,
        radiusKm: parsedRadius,
        limit: 20,
      });
      setResults(Array.isArray(response?.results) ? response.results : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete your search.'
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch();
  }

  function handleUseMyLocation(autoSearch = false) {
    setGeoNotice(null);
    if (!('geolocation' in navigator)) {
      setShowLocationOptions(true);
      setGeoNotice(
        'Automatic location is not available on this device. Select a nearby city below.'
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setLatInput(String(lat));
        setLngInput(String(lng));
        setUseProximity(true);
        setGeoNotice('Hospitals are sorted closest to your current location.');
        if (autoSearch) {
          void runSearch({
            overrideLat: lat,
            overrideLng: lng,
            forceProximity: true,
          });
        }
      },
      () => {
        setShowLocationOptions(true);
        setGeoNotice(
          'Location access was declined. Select a nearby city below instead.'
        );
      },
      { timeout: 8000 }
    );
  }

  function handleApplyCityPreset(preset: (typeof CITY_PRESETS)[number]) {
    setLatInput(String(preset.lat));
    setLngInput(String(preset.lng));
    setStateFilter(preset.state);
    setUseProximity(true);
    setGeoNotice(`Sorting hospitals near ${preset.label}.`);
    void runSearch({
      overrideLat: preset.lat,
      overrideLng: preset.lng,
      overrideState: preset.state,
      forceProximity: true,
    });
  }

  const displayedResults = useMemo(() => {
    if (readinessFilter === 'ready') {
      return results.filter((r) => r.status === 'AVAILABLE' && !r.isStale);
    }
    return results;
  }, [results, readinessFilter]);

  const readyCount = useMemo(
    () => results.filter((r) => r.status === 'AVAILABLE' && !r.isStale).length,
    [results]
  );

  return (
    <div className="space-y-10">
      {/* Life-Safety Emergency Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-sm text-red-950">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <p>
            <strong className="font-semibold">Immediate medical crisis?</strong>{' '}
            Call local emergency services first, then check nearest ready
            hospitals below.
          </p>
        </div>
        <a
          href="tel:112"
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
        >
          <Phone className="h-3.5 w-3.5" />
          <span>Call 112 Emergency</span>
        </a>
      </div>

      {/* Emergency Finder Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-slate-900 p-6 text-white sm:p-8 lg:col-span-7">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-red-400">
              Emergency Hospital Equipment Locator
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
              Find verified hospitals with emergency equipment ready now
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Locate available oxygen, ICU beds, ventilators, defibrillators,
              and dialysis nearby—with direct hospital phone numbers and
              directions.
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="equipment-query"
                className="block text-sm font-medium text-slate-200"
              >
                Emergency equipment needed
              </label>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="equipment-query"
                  type="text"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  placeholder="Type e.g. Oxygen, ICU Bed, Ventilator, Dialysis..."
                  className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-white py-3 pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label
                  htmlFor="state-filter"
                  className="block text-xs font-medium text-slate-300"
                >
                  State
                </label>
                <select
                  id="state-filter"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                >
                  <option value="">All States</option>
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2 sm:col-span-8">
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] flex-1 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {loading ? 'Searching...' : 'Find Hospitals'}
                </button>
                <button
                  type="button"
                  onClick={() => handleUseMyLocation(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <Compass className="h-4 w-4 text-red-400" />
                  <span>Near Me</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLocationOptions((v) => !v)}
                  aria-expanded={showLocationOptions}
                  aria-label="Adjust distance and city options"
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors shrink-0 ${
                    showLocationOptions || useProximity
                      ? 'border-red-500 bg-red-600/20 text-white'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>

            {showLocationOptions && (
              <div className="space-y-3 border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useProximity}
                      onChange={(e) => setUseProximity(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-red-600 focus:ring-red-500"
                    />
                    <span>Sort by closest distance</span>
                  </label>
                  <select
                    aria-label="Maximum distance radius"
                    value={radiusKm}
                    disabled={!useProximity}
                    onChange={(e) => setRadiusKm(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                  >
                    <option value="10">Within 10 km</option>
                    <option value="25">Within 25 km</option>
                    <option value="50">Within 50 km</option>
                    <option value="150">Within 150 km</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400">City shortcuts:</span>
                  {CITY_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyCityPreset(preset)}
                      className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {geoNotice && (
              <p className="text-xs font-medium text-emerald-300">{geoNotice}</p>
            )}
          </form>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 sm:h-80 lg:h-full">
            {!heroImgFailed ? (
              <img
                src={EMERGENCY_BAY_IMAGE}
                alt="Hospital emergency resuscitation bay prepared with oxygen console, defibrillator, and patient monitor"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-center text-white">
                <ShieldCheck className="h-10 w-10 text-red-400" />
                <p className="mt-3 font-display text-lg font-semibold">
                  Emergency Care Network
                </p>
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6 text-white">
              <p className="font-display text-sm font-semibold">
                Verified hospital readiness before you travel
              </p>
              <p className="mt-1 text-xs text-slate-200">
                Direct facility phone numbers · Distance sorting · 24h update
                checks
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Emergency Triage Strip */}
      <section aria-label="Common emergency needs" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Quick Emergency Categories
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_NEEDS.map((need) => {
              const active =
                equipment.toLowerCase() === need.query.toLowerCase();
              return (
                <button
                  key={need.label}
                  type="button"
                  onClick={() => {
                    setEquipment(need.query);
                    void runSearch({ overrideEquipment: need.query });
                  }}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {need.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EMERGENCY_TRIAGE_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = equipment
              .toLowerCase()
              .includes(card.query.toLowerCase());
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => {
                  setEquipment(card.query);
                  void runSearch({ overrideEquipment: card.query });
                }}
                className={`group flex flex-col justify-between gap-4 rounded-xl border p-5 text-left transition-colors ${
                  isSelected
                    ? 'border-red-600 bg-white ring-1 ring-red-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <Icon
                    className={`h-5 w-5 ${
                      isSelected ? 'text-red-600' : 'text-teal-700'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {card.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 group-hover:underline">
                  <span>Search hospitals</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Results & Error Region */}
      <div aria-live="polite" className="space-y-4">
        {error && (
          <div className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-medium text-amber-950">
                  Live hospital updates are temporarily unavailable
                </p>
                <p className="mt-1 text-xs text-amber-900">
                  {error} If this is an urgent medical emergency, please call
                  112 or head to the nearest emergency room.
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => void runSearch()}
                className="min-h-[44px] rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 whitespace-nowrap"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {(loading || hasSearched) && !error && (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-baseline gap-3">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Verified Hospitals for &ldquo;{equipment}&rdquo;
                </h2>
                {!loading && (
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {displayedResults.length}{' '}
                    {displayedResults.length === 1 ? 'facility' : 'facilities'}
                  </span>
                )}
              </div>

              {!loading && results.length > 0 && (
                <div
                  role="tablist"
                  aria-label="Filter results by readiness"
                  className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readinessFilter === 'all'}
                    onClick={() => setReadinessFilter('all')}
                    className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      readinessFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Results ({results.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readinessFilter === 'ready'}
                    onClick={() => setReadinessFilter('ready')}
                    className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      readinessFilter === 'ready'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Confirmed Ready ({readyCount})
                  </button>
                </div>
              )}
            </div>

            {loading && (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-2">
                      <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
                    </div>
                    <div className="h-10 w-36 animate-pulse rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            )}

            {!loading && displayedResults.length === 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
                <p className="font-display text-base font-semibold text-slate-900">
                  {readinessFilter === 'ready' && results.length > 0
                    ? 'No facilities reported fresh, full stock within the last 24 hours'
                    : `No verified hospitals currently list ${equipment}${
                        stateFilter ? ` in ${stateFilter}` : ''
                      }`}
                </p>
                <p className="mx-auto max-w-md text-sm text-slate-600">
                  {readinessFilter === 'ready' && results.length > 0
                    ? 'Switch back to All Results to see facilities with limited stock or older updates you can call directly.'
                    : 'Try selecting All States, widening your distance radius, or calling 112 for urgent dispatch.'}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  {readinessFilter === 'ready' && results.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setReadinessFilter('all')}
                      className="min-h-[44px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                    >
                      Show All Results ({results.length})
                    </button>
                  )}
                  {stateFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setStateFilter('');
                        void runSearch({ overrideState: '' });
                      }}
                      className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Search All States
                    </button>
                  )}
                </div>
              </div>
            )}

            {!loading && displayedResults.length > 0 && (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {displayedResults.map((item) => {
                  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${item.hospital.lat},${item.hospital.lng}`
                  )}`;

                  return (
                    <article
                      key={`${item.hospital.id}-${item.equipment.id}`}
                      className="flex flex-col gap-5 p-5 transition-colors hover:bg-slate-50/70 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="font-display text-lg font-semibold text-slate-900">
                            {item.hospital.name}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Verified</span>
                          </span>
                          {item.distanceKm != null && (
                            <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                              · {item.distanceKm} km away
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                            <span>
                              {item.hospital.address}
                              {item.hospital.lga
                                ? `, ${item.hospital.lga}`
                                : ''}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.hospital.state}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm">
                          <StatusIndicator
                            status={item.status}
                            isStale={item.isStale}
                          />
                          {item.quantity != null && (
                            <span className="font-mono text-xs text-slate-700 tabular-nums">
                              {item.quantity}{' '}
                              {item.quantity === 1 ? 'unit' : 'units'} reported
                            </span>
                          )}
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            Updated {formatUpdatedAt(item.updatedAt)}
                          </span>
                        </div>

                        {item.isStale && (
                          <p className="text-xs font-medium text-amber-800">
                            Last updated over 24 hours ago — call the hospital
                            desk to confirm availability before leaving.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {item.hospital.phone && (
                          <a
                            href={`tel:${item.hospital.phone}`}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
                          >
                            <Phone className="h-4 w-4" />
                            <span>Call Hospital</span>
                          </a>
                        )}
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                        >
                          <span>Get Directions</span>
                          <ExternalLink className="h-4 w-4 text-slate-400" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onSelectHospital(item.hospital.id)}
                          className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                        >
                          All Equipment
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Reassuring Emergency Readiness Overview */}
      <section className="grid grid-cols-1 items-stretch gap-8 border-t border-slate-200 pt-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:h-full">
            {!suiteImgFailed ? (
              <img
                src={DIAGNOSTIC_IMAGE}
                alt="Hospital diagnostic imaging suite with CT scanner"
                referrerPolicy="no-referrer"
                onError={() => setSuiteImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-200 p-6 text-sm text-slate-600">
                Verified Hospital Care Network
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center space-y-6 lg:col-span-7">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Built for urgent hospital coordination
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Avoid arriving at a facility without working equipment. Confirm
              readiness, speak with the desk, and get directions in one place.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            <div className="py-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                01. Tap an urgent category or Near Me
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Start immediately with Oxygen, ICU Beds, Ventilators, or
                Defibrillators, sorted by distance from you.
              </p>
            </div>
            <div className="py-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                02. Filter for fresh, confirmed stock
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Switch to Confirmed Ready to hide limited or older listings, or
                check timestamps before calling.
              </p>
            </div>
            <div className="py-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                03. Call ahead and drive directly
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Every verified listing gives you direct hospital phone access
                and turn-by-turn map directions.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
