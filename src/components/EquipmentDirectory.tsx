import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, Search } from 'lucide-react';
import { apiClient } from '../api/client';
import type { EquipmentItem } from '../types/api';

interface EquipmentDirectoryProps {
  onFindEquipment: (equipmentName: string) => void;
}

const KNOWN_CATEGORIES = [
  'All',
  'Respiratory',
  'Critical care',
  'Imaging',
  'Renal',
  'Cardiac',
  'Neonatal',
];

const PLAIN_DESCRIPTIONS: Record<string, string> = {
  'Oxygen Concentrator':
    'Supplies steady medical oxygen for patients having trouble breathing.',
  'Oxygen Cylinder':
    'Portable oxygen tank used during emergencies and hospital transfers.',
  Ventilator:
    'Breathing support machine for patients who cannot breathe easily on their own.',
  'Dialysis Machine':
    'Filters waste and fluid from the blood when kidneys need support.',
  'ICU Bed':
    'Intensive care bed equipped for continuous monitoring and urgent care.',
  'Neonatal Incubator':
    'Warm, protective care unit for premature or sick newborn babies.',
  Defibrillator:
    'Emergency heart device used to restore a normal heartbeat.',
  'X-Ray Machine':
    'Quick imaging to check bones, chest, lungs, and injuries.',
  'CT Scanner':
    'Detailed cross-section scans of the brain, chest, and internal organs.',
  'Ultrasound Machine':
    'Safe sound-wave imaging for pregnancy, abdomen, and heart checks.',
};

export function EquipmentDirectory({
  onFindEquipment,
}: EquipmentDirectoryProps) {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadEquipment(category: string) {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listEquipment(
        category === 'All' ? undefined : category
      );
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load equipment guide.'
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEquipment(selectedCategory);
  }, [selectedCategory]);

  const filteredItems = useMemo(() => {
    const safeItems = Array.isArray(items) ? items : [];
    const q = filterText.trim().toLowerCase();
    if (!q) return safeItems;
    return safeItems.filter((item) => {
      const desc = PLAIN_DESCRIPTIONS[item.name]?.toLowerCase() || '';
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q)) ||
        desc.includes(q)
      );
    });
  }, [items, filterText]);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
          Equipment Guide
        </h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">
          Not sure what each piece of hospital equipment does? Browse by care
          type below and tap any item to see which hospitals have it ready.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter by care category"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {KNOWN_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search by name or need..."
            aria-label="Search equipment guide"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
      </div>

      {error && (
        <div className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-medium text-amber-950">
                Live equipment list is temporarily unavailable
              </p>
              <p className="mt-1 text-xs text-amber-900">{error}</p>
            </div>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void loadEquipment(selectedCategory)}
              className="min-h-[44px] rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No matching equipment found
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            Try choosing &ldquo;All&rdquo; categories or clearing your search
            box.
          </p>
        </div>
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const plainSummary =
              PLAIN_DESCRIPTIONS[item.name] ||
              'Hospital care equipment reported by verified facilities.';
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {item.category || 'General Care'}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {item.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {plainSummary}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onFindEquipment(item.name)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>Find Hospitals</span>
                    <ArrowUpRight className="h-4 w-4 text-teal-700" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
