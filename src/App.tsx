import { useState } from 'react';
import { getStoredSession, setStoredSession } from './api/client';
import { EquipmentDirectory } from './components/EquipmentDirectory';
import { HospitalDetailDrawer } from './components/HospitalDetailDrawer';
import { HowItWorks } from './components/HowItWorks';
import { SearchWorkspace } from './components/SearchWorkspace';
import { StaffPortal } from './components/StaffPortal';
import { TopBar, type ActiveView } from './components/TopBar';
import type { AuthSession } from './types/api';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('search');
  const [session, setSession] = useState<AuthSession | null>(() =>
    getStoredSession()
  );
  const [searchSeedEquipment, setSearchSeedEquipment] = useState<
    string | undefined
  >(undefined);
  const [locateTriggerCount, setLocateTriggerCount] = useState(0);
  const [selectedHospitalId, setSelectedHospitalId] = useState<number | null>(
    null
  );
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  function navigateTo(view: ActiveView) {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLoginSuccess(newSession: AuthSession) {
    setStoredSession(newSession);
    setSession(newSession);
    setSessionNotice(null);
  }

  function handleSignOut() {
    setStoredSession(null);
    setSession(null);
  }

  function handleUnauthorized() {
    setStoredSession(null);
    setSession(null);
    setSessionNotice('Your session expired. Please sign in again.');
  }

  function handleFindNearMe() {
    navigateTo('search');
    setLocateTriggerCount((c) => c + 1);
  }

  function handleFindEquipmentFromDirectory(equipmentName: string) {
    setSearchSeedEquipment(equipmentName);
    navigateTo('search');
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <TopBar
        activeView={activeView}
        onNavigate={navigateTo}
        onFindNearMe={handleFindNearMe}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        {sessionNotice && (
          <div className="mb-6 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>{sessionNotice}</span>
            <button
              type="button"
              onClick={() => setSessionNotice(null)}
              className="text-xs font-medium text-amber-800 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeView === 'search' && (
          <SearchWorkspace
            initialEquipment={searchSeedEquipment}
            locateTriggerCount={locateTriggerCount}
            onSelectHospital={(id) => setSelectedHospitalId(id)}
          />
        )}

        {activeView === 'equipment' && (
          <EquipmentDirectory
            onFindEquipment={handleFindEquipmentFromDirectory}
          />
        )}

        {activeView === 'how-it-works' && (
          <HowItWorks
            onStartSearch={() => navigateTo('search')}
            onOpenEquipmentGuide={() => navigateTo('equipment')}
          />
        )}

        {activeView === 'staff' && (
          <StaffPortal
            session={session}
            onLoginSuccess={handleLoginSuccess}
            onSignOut={handleSignOut}
            onUnauthorized={handleUnauthorized}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>MedGrid · Verified Hospital Equipment Finder</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('equipment')}
              className="py-1 text-slate-600 hover:text-slate-900"
            >
              Equipment Guide
            </button>
            <button
              type="button"
              onClick={() => navigateTo('how-it-works')}
              className="py-1 text-slate-600 hover:text-slate-900"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => navigateTo('staff')}
              className="py-1 text-slate-600 hover:text-slate-900"
            >
              For Hospitals
            </button>
          </div>
        </div>
      </footer>

      <HospitalDetailDrawer
        hospitalId={selectedHospitalId}
        onClose={() => setSelectedHospitalId(null)}
      />
    </div>
  );
}
