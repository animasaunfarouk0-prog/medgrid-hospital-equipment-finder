import { CheckCircle2, Clock, Compass, Phone, ShieldCheck } from 'lucide-react';

interface HowItWorksProps {
  onStartSearch: () => void;
  onOpenEquipmentGuide: () => void;
}

const CARE_ROOM_IMAGE = '/src/assets/images/hero_medical_care_1795810300036.jpg';

export function HowItWorks({
  onStartSearch,
  onOpenEquipmentGuide,
}: HowItWorksProps) {
  return (
    <div className="space-y-12">
      <section className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12">
        <div className="flex flex-col justify-center space-y-4 lg:col-span-7">
          <p className="text-xs font-semibold tracking-wide text-red-700">
            Emergency Response Guide
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl">
            How to find emergency hospital equipment quickly
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            In an urgent medical situation, arriving at a hospital that lacks
            the needed equipment costs critical time. Follow these three steps
            to locate ready care fast.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onStartSearch}
              className="min-h-[44px] rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700"
            >
              Open Emergency Finder
            </button>
            <a
              href="tel:112"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-red-600" />
              <span>Call 112 Emergency</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:h-full">
            <img
              src={CARE_ROOM_IMAGE}
              alt="Hospital critical care bed with oxygen concentrator and patient monitoring"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <Compass className="h-5 w-5 text-red-600" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            01. Tap Near Me or an urgent need
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Choose Oxygen, ICU Bed, Ventilator, Defibrillator, or Dialysis and
            turn on Near Me to rank verified hospitals by distance.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <Clock className="h-5 w-5 text-amber-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            02. Check freshness &amp; stock level
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Look for <strong className="text-emerald-700">Available</strong>{' '}
            or <strong className="text-amber-700">Limited Stock</strong>. Any
            update older than 24 hours displays a clear call-ahead warning.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <Phone className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            03. Call the hospital &amp; drive directly
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Call the facility desk while in transit so staff can prepare arrival,
            and tap Get Directions for turn-by-turn navigation.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Understanding availability statuses
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Verified hospitals report unit availability directly so you know
              what to expect before arriving.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Available</span>
            </p>
            <p className="text-sm text-slate-600">
              Units are actively ready for incoming patients according to the
              hospital&apos;s latest report.
            </p>
          </div>

          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
              <Clock className="h-4 w-4" />
              <span>Limited Stock or Stale (&gt;24h)</span>
            </p>
            <p className="text-sm text-slate-600">
              Only 1–2 units remain, or the report is over 24 hours old. Always
              call the hospital phone line to confirm before leaving.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onStartSearch}
            className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
          >
            Find Equipment Now
          </button>
          <button
            type="button"
            onClick={onOpenEquipmentGuide}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Equipment Guide
          </button>
        </div>
      </section>
    </div>
  );
}
