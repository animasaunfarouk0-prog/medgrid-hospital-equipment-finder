import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  RefreshCw,
  Search,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type {
  AuthSession,
  AvailabilityRecord,
  AvailabilityStatus,
  EquipmentItem,
} from '../types/api';
import { formatUpdatedAt, StatusIndicator } from './StatusIndicator';
import { AddEquipmentForm } from './AddEquipmentForm';

interface StaffPortalProps {
  session: AuthSession | null;
  onLoginSuccess: (session: AuthSession) => void;
  onSignOut: () => void;
  onUnauthorized: () => void;
}

interface EditableRow {
  equipment: EquipmentItem;
  existing?: AvailabilityRecord;
  draftStatus: AvailabilityStatus;
  draftQuantity: string;
  saving: boolean;
  feedback?: { type: 'success' | 'error'; message: string };
}

export function StaffPortal({
  session,
  onLoginSuccess,
  onSignOut,
  onUnauthorized,
}: StaffPortalProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register hospital form state
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [address, setAddress] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [lga, setLga] = useState('');
  const [phone, setPhone] = useState('');
  const [lat, setLat] = useState('6.5244');
  const [lng, setLng] = useState('3.3792');
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<string | null>(null);
  // Shown on the sign-in tab if automatic sign-in after registering fails
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  // Shown on the stock page right after a new hospital registers
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  // Staff inventory editor state
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | AvailabilityStatus | 'UNSET'
  >('ALL');
  const [searchText, setSearchText] = useState('');

  const isStaff = session?.role === 'HOSPITAL_STAFF';

  async function loadStaffInventory() {
    if (!session || !isStaff) return;
    setInventoryLoading(true);
    setInventoryError(null);

    try {
      const [mine, allEquipment] = await Promise.all([
        apiClient.getMyAvailability(session.token, onUnauthorized),
        apiClient.listEquipment(),
      ]);

      const safeMine = Array.isArray(mine) ? mine : [];
      const safeEquipment = Array.isArray(allEquipment) ? allEquipment : [];

      const byEquipmentId = new Map<number, AvailabilityRecord>();
      for (const rec of safeMine) {
        byEquipmentId.set(rec.equipmentId, rec);
      }

      const combined: EditableRow[] = safeEquipment.map((eq) => {
        const existing = byEquipmentId.get(eq.id);
        return {
          equipment: eq,
          existing,
          draftStatus: existing?.status ?? 'UNAVAILABLE',
          draftQuantity:
            existing?.quantity != null ? String(existing.quantity) : '',
          saving: false,
        };
      });

      setRows(combined);
    } catch (err) {
      setInventoryError(
        err instanceof Error ? err.message : 'Unable to load hospital stock.'
      );
    } finally {
      setInventoryLoading(false);
    }
  }

  useEffect(() => {
    if (isStaff) {
      void loadStaffInventory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, isStaff]);

  useEffect(() => {
    if (!session) setPendingNotice(null);
  }, [session]);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginNotice(null);
    setLoginLoading(true);
    try {
      const res = await apiClient.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      onLoginSuccess({
        token: res.token,
        role: res.role,
        hospitalId: res.hospitalId,
        email: loginEmail.trim(),
      });
      setLoginPassword('');
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Unable to sign in.'
      );
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setRegError(null);
    setRegSuccess(null);

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setRegError('Latitude and longitude must be valid numbers.');
      return;
    }

    const email = regEmail.trim();
    const password = regPassword;

    setRegLoading(true);
    try {
      const res = await apiClient.registerHospital({
        email,
        password,
        hospitalName: hospitalName.trim(),
        address: address.trim(),
        state: stateName.trim(),
        lga: lga.trim() || undefined,
        phone: phone.trim() || undefined,
        lat: parsedLat,
        lng: parsedLng,
      });
      setRegSuccess(res.message);
    } catch (err) {
      setRegError(
        err instanceof Error ? err.message : 'Failed to register hospital.'
      );
      setRegLoading(false);
      return;
    }

    // Registration worked: clear the form
    setRegPassword('');
    setHospitalName('');
    setAddress('');
    setLga('');
    setPhone('');

    // ...and sign the new hospital in automatically
    try {
      const loginRes = await apiClient.login({ email, password });
      setPendingNotice(
        'Your hospital is registered and waiting for verification. You can set up your stock now. It will appear in public search once it is verified.'
      );
      onLoginSuccess({
        token: loginRes.token,
        role: loginRes.role,
        hospitalId: loginRes.hospitalId,
        email,
      });
    } catch {
      // Registered, but automatic sign-in failed: send them to the sign-in tab
      setLoginEmail(email);
      setRegEmail('');
      setLoginNotice('Registration complete. Please sign in with your new account.');
      setAuthTab('login');
    } finally {
      setRegLoading(false);
    }
  }

  function handleUseCurrentLocation() {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(pos.coords.latitude.toFixed(5));
      setLng(pos.coords.longitude.toFixed(5));
    });
  }

  function updateRowDraft(
    equipmentId: number,
    patch: Partial<Pick<EditableRow, 'draftStatus' | 'draftQuantity'>>
  ) {
    setRows((prev) =>
      prev.map((r) =>
        r.equipment.id === equipmentId
          ? { ...r, ...patch, feedback: undefined }
          : r
      )
    );
  }

  async function handleSaveRow(row: EditableRow) {
    if (!session) return;

    let quantity: number | null = null;
    if (row.draftQuantity.trim() !== '') {
      const parsed = Number(row.draftQuantity);
      if (!Number.isInteger(parsed) || parsed < 0) {
        setRows((prev) =>
          prev.map((r) =>
            r.equipment.id === row.equipment.id
              ? {
                  ...r,
                  feedback: {
                    type: 'error',
                    message: 'Quantity must be a whole number (0 or higher).',
                  },
                }
              : r
          )
        );
        return;
      }
      quantity = parsed;
    }

    setRows((prev) =>
      prev.map((r) =>
        r.equipment.id === row.equipment.id
          ? { ...r, saving: true, feedback: undefined }
          : r
      )
    );

    try {
      const updated = await apiClient.updateAvailability(
        row.equipment.id,
        { status: row.draftStatus, quantity },
        session.token,
        onUnauthorized
      );

      setRows((prev) =>
        prev.map((r) =>
          r.equipment.id === row.equipment.id
            ? {
                ...r,
                saving: false,
                existing: { ...updated, equipment: r.equipment },
                draftStatus: updated.status,
                draftQuantity:
                  updated.quantity != null ? String(updated.quantity) : '',
                feedback: { type: 'success', message: 'Saved' },
              }
            : r
        )
      );
    } catch (err) {
      setRows((prev) =>
        prev.map((r) =>
          r.equipment.id === row.equipment.id
            ? {
                ...r,
                saving: false,
                feedback: {
                  type: 'error',
                  message:
                    err instanceof Error ? err.message : 'Save failed',
                },
              }
            : r
        )
      );
    }
  }

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rows.filter((r) => {
      if (q) {
        const matchName = r.equipment.name.toLowerCase().includes(q);
        const matchCat = r.equipment.category?.toLowerCase().includes(q);
        if (!matchName && !matchCat) return false;
      }
      if (statusFilter === 'UNSET') {
        return !r.existing;
      }
      if (statusFilter !== 'ALL') {
        return r.existing?.status === statusFilter;
      }
      return true;
    });
  }, [rows, searchText, statusFilter]);

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="border-b border-slate-200 pb-5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Hospital Staff Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to update your facility&apos;s live equipment availability or
            register a new hospital for verification.
          </p>
        </div>

        {session?.role === 'ADMIN' && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <span>
              You are currently signed in as an <strong>ADMIN</strong> account.
              Stock updates require a <strong>HOSPITAL_STAFF</strong> account.
            </span>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white">
          <div
            role="tablist"
            className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/60"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'login'}
              onClick={() => setAuthTab('login')}
              className={`py-3.5 text-sm font-medium transition-colors ${
                authTab === 'login'
                  ? 'border-b-2 border-teal-700 bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Staff Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'register'}
              onClick={() => setAuthTab('register')}
              className={`py-3.5 text-sm font-medium transition-colors ${
                authTab === 'register'
                  ? 'border-b-2 border-teal-700 bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register Hospital
            </button>
          </div>

          {authTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5 p-6">
              {loginNotice && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{loginNotice}</span>
                </div>
              )}
              {loginError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="staff-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Work Email
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="staff@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="staff-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {loginLoading ? 'Signing in...' : 'Sign In'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 p-6">
              {regError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{regError}</span>
                </div>
              )}
              {regSuccess && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{regSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Staff Email *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ops@hospital.org"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password (8+ chars) *
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-hospital-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Hospital Name *
                </label>
                <input
                  id="reg-hospital-name"
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="St. Nicholas Medical Centre"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-address"
                  className="block text-xs font-medium text-slate-700"
                >
                  Street Address *
                </label>
                <input
                  id="reg-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="57 Campbell Street, Lagos Island"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="reg-state"
                    className="block text-xs font-medium text-slate-700"
                  >
                    State *
                  </label>
                  <input
                    id="reg-state"
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-lga"
                    className="block text-xs font-medium text-slate-700"
                  >
                    LGA
                  </label>
                  <input
                    id="reg-lga"
                    type="text"
                    value={lga}
                    onChange={(e) => setLga(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Phone
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Facility Coordinates *
                  </span>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Use Current Coordinates</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-lat"
                      className="block text-xs text-slate-500"
                    >
                      Latitude
                    </label>
                    <input
                      id="reg-lat"
                      type="number"
                      step="any"
                      required
                      value={lat}
                      onChange={(e) => setLat(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-lng"
                      className="block text-xs text-slate-500"
                    >
                      Longitude
                    </label>
                    <input
                      id="reg-lng"
                      type="number"
                      step="any"
                      required
                      value={lng}
                      onChange={(e) => setLng(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={regLoading}
                  className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {regLoading ? 'Submitting...' : 'Register Hospital'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            Hospital ID #{session.hospitalId ?? '—'}
            {session.email ? ` · ${session.email}` : ''}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            Facility Equipment Stock
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Update availability status and unit counts for your hospital.
            Changes appear immediately in public search once your facility is
            verified.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadStaffInventory()}
            disabled={inventoryLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${inventoryLoading ? 'animate-spin' : ''}`}
            />
            <span>Reload Stock</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Sign Out
          </button>
        </div>
      </div>

      {pendingNotice && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>{pendingNotice}</span>
          <button
            type="button"
            onClick={() => setPendingNotice(null)}
            className="shrink-0 text-xs font-medium text-amber-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <AddEquipmentForm
        token={session.token}
        onUnauthorized={onUnauthorized}
        onAdded={(name) => {
          setSearchText(name);
          setStatusFilter('ALL');
          void loadStaffInventory();
        }}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Stock status filter"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              { id: 'ALL', label: 'All Items' },
              { id: 'AVAILABLE', label: 'Available' },
              { id: 'LIMITED', label: 'Limited' },
              { id: 'UNAVAILABLE', label: 'Unavailable' },
              { id: 'UNSET', label: 'Not Logged' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter equipment..."
            aria-label="Filter facility equipment"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {inventoryError && (
        <div className="flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            <div>
              <p className="text-sm font-medium text-red-900">
                Could not load facility inventory
              </p>
              <p className="mt-1 text-xs text-red-800">{inventoryError}</p>
            </div>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void loadStaffInventory()}
              className="rounded-lg bg-red-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-800 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {inventoryLoading && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="flex items-center justify-between px-6 py-4"
            >
              <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
              <div className="h-8 w-56 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {!inventoryLoading && !inventoryError && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Equipment</th>
                <th className="px-5 py-3.5">Current State</th>
                <th className="px-5 py-3.5">New Status</th>
                <th className="px-5 py-3.5">Quantity</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-sm text-slate-600"
                  >
                    No equipment matches your current filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const hasChanges =
                    row.draftStatus !== (row.existing?.status ?? 'UNAVAILABLE') ||
                    row.draftQuantity !==
                      (row.existing?.quantity != null
                        ? String(row.existing.quantity)
                        : '') ||
                    !row.existing;

                  return (
                    <tr key={row.equipment.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900">
                          {row.equipment.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {row.equipment.category || 'General'}
                          {row.existing && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">
                                Updated {formatUpdatedAt(row.existing.updatedAt)}
                              </span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {row.existing ? (
                          <StatusIndicator status={row.existing.status} />
                        ) : (
                          <span className="text-xs text-slate-400">
                            Not yet logged
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          aria-label={`Status for ${row.equipment.name}`}
                          value={row.draftStatus}
                          onChange={(e) =>
                            updateRowDraft(row.equipment.id, {
                              draftStatus: e.target.value as AvailabilityStatus,
                            })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="LIMITED">LIMITED</option>
                          <option value="UNAVAILABLE">UNAVAILABLE</option>
                        </select>
                      </td>

                      <td className="px-5 py-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Quantity for ${row.equipment.name}`}
                          value={row.draftQuantity}
                          onChange={(e) =>
                            updateRowDraft(row.equipment.id, {
                              draftQuantity: e.target.value,
                            })
                          }
                          placeholder="0"
                          className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                        />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          {row.feedback && (
                            <span
                              className={`text-xs ${
                                row.feedback.type === 'success'
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {row.feedback.message}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={row.saving}
                            onClick={() => void handleSaveRow(row)}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              hasChanges
                                ? 'bg-teal-700 text-white hover:bg-teal-800'
                                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            } disabled:opacity-50`}
                          >
                            {row.saving ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}