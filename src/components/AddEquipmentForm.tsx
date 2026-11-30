import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { apiClient } from '../api/client';

interface AddEquipmentFormProps {
  token: string;
  onUnauthorized: () => void;
  onAdded: (name: string) => void;
}

export function AddEquipmentForm({
  token,
  onUnauthorized,
  onAdded,
}: AddEquipmentFormProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Equipment name must be at least 2 characters.');
      return;
    }

    setLoading(true);
    try {
      const created = await apiClient.createEquipment(
        { name: cleanName, category: category.trim() || undefined },
        token,
        onUnauthorized
      );
      setSuccess(`"${created.name}" was added. Set its status in the table below.`);
      setName('');
      setCategory('');
      onAdded(created.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add equipment.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-sm font-medium text-slate-900">
          Equipment not on the list?
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {open ? 'Close' : 'Add new equipment'}
        </span>
      </button>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-t border-slate-200 p-5"
        >
          <p className="text-xs text-slate-600">
            New equipment is added to the shared list that every hospital and
            patient sees, so please use a clear, standard name. Only verified
            hospitals can add equipment.
          </p>

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-equipment-name"
                className="block text-xs font-medium text-slate-700"
              >
                Equipment name *
              </label>
              <input
                id="new-equipment-name"
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Infusion Pump"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="new-equipment-category"
                className="block text-xs font-medium text-slate-700"
              >
                Category (optional)
              </label>
              <input
                id="new-equipment-category"
                type="text"
                maxLength={40}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Critical care"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add equipment'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}