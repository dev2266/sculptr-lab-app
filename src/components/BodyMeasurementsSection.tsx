import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pencil, Ruler, Table as TableIcon, Trash2, TrendingUp } from 'lucide-react';
import { BodyMeasurementEntry, MeasurementSite } from '../types';
import { dbService } from '../lib/db';
import { toLocalDateKey } from '../lib/splitTemplates';
import { MEASUREMENT_SITES, validateMeasurementInput } from '../lib/validators';
import { cn } from '../lib/utils';
import { haptics } from '../lib/haptics';
import { useToast } from '../contexts/ToastContext';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';

export const BodyMeasurementsSection: React.FC = () => {
  const { showToast } = useToast();
  const todayKey = toLocalDateKey(new Date());

  const [entries, setEntries] = useState<BodyMeasurementEntry[]>([]);
  const [dateInput, setDateInput] = useState(todayKey);
  const [values, setValues] = useState<Record<MeasurementSite, string>>({
    waist: '',
    chest: '',
    arms: '',
    thighs: '',
    neck: '',
  });
  const [editingEntry, setEditingEntry] = useState<BodyMeasurementEntry | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<MeasurementSite | 'date', string>>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedSite, setSelectedSite] = useState<MeasurementSite>('waist');
  const [showTableView, setShowTableView] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const loadMeasurements = async () => {
    const list = await dbService.getBodyMeasurements();
    setEntries(list);
    if (list.length > 0) {
      setSaveState((prev) => (prev === 'idle' ? 'saved' : prev));
    }
  };

  useEffect(() => {
    loadMeasurements();
    const handleSync = () => {
      loadMeasurements();
    };
    window.addEventListener('sculptr-data-changed', handleSync);
    return () => window.removeEventListener('sculptr-data-changed', handleSync);
  }, []);

  const resetForm = () => {
    setDateInput(toLocalDateKey(new Date()));
    setValues({ waist: '', chest: '', arms: '', thighs: '', neck: '' });
    setEditingEntry(null);
    setFormError(null);
    setFieldErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentTodayKey = toLocalDateKey(new Date());
    const result = validateMeasurementInput(
      {
        date: dateInput,
        waist: values.waist,
        chest: values.chest,
        arms: values.arms,
        thighs: values.thighs,
        neck: values.neck,
      },
      currentTodayKey
    );

    if (!result.valid || !result.values) {
      setFormError(result.error || 'Please check your measurement values.');
      setFieldErrors(result.fieldErrors || {});
      return;
    }

    const entry: BodyMeasurementEntry = {
      id: editingEntry?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...result.values,
      timestamp: editingEntry?.timestamp || Date.now(),
      updatedAt: Date.now(),
    };

    try {
      setSaveState('saving');
      await dbService.saveBodyMeasurement(entry);
      await loadMeasurements();
      setSaveState('saved');
      setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      haptics.success();
      showToast(editingEntry ? 'Measurement updated' : 'Measurements saved', 'success');
      resetForm();
    } catch {
      setSaveState('error');
      setFormError('Could not save measurement. Try again.');
    }
  };

  const startEdit = (entry: BodyMeasurementEntry) => {
    haptics.light();
    setEditingEntry(entry);
    setDateInput(entry.date);
    setValues({
      waist: typeof entry.waist === 'number' ? String(entry.waist) : '',
      chest: typeof entry.chest === 'number' ? String(entry.chest) : '',
      arms: typeof entry.arms === 'number' ? String(entry.arms) : '',
      thighs: typeof entry.thighs === 'number' ? String(entry.thighs) : '',
      neck: typeof entry.neck === 'number' ? String(entry.neck) : '',
    });
    setFormError(null);
    setFieldErrors({});
  };

  const handleConfirmDelete = async (id: string) => {
    haptics.warning();
    await dbService.deleteBodyMeasurement(id);
    setConfirmDeleteId(null);
    if (editingEntry?.id === id) {
      resetForm();
    }
    await loadMeasurements();
    showToast('Measurement deleted', 'info');
  };

  const selectedSiteMeta = MEASUREMENT_SITES.find((s) => s.key === selectedSite) || MEASUREMENT_SITES[0];

  const chartData = useMemo(() => {
    return [...entries]
      .filter((entry) => typeof entry[selectedSite] === 'number' && Number.isFinite(entry[selectedSite]))
      .sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        return cmp !== 0 ? cmp : (a.timestamp || 0) - (b.timestamp || 0);
      })
      .map((entry) => ({
        id: entry.id,
        date: entry.date,
        shortDate: entry.date.slice(5),
        value: entry[selectedSite] as number,
      }));
  }, [entries, selectedSite]);

  return (
    <section className="w-full rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] flex items-center gap-2">
            <Ruler size={18} className="text-[#C87533]" />
            Body measurements
          </h2>
          <p className="text-[0.75rem] text-[#B5B5B5] mt-0.5">Track circumference in centimetres (cm)</p>
        </div>
        <span
          role="status"
          aria-live="polite"
          className={cn(
            'h-[28px] px-2.5 rounded-full border text-[0.75rem] font-medium inline-flex items-center shrink-0 tabular-nums',
            saveState === 'unsaved' || saveState === 'saving' || saveState === 'error'
              ? 'bg-[#0E0F10] border-[#C87533] text-[#C87533]'
              : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5]'
          )}
        >
          {saveState === 'saving'
            ? 'Saving…'
            : saveState === 'unsaved'
            ? 'Unsaved changes'
            : saveState === 'error'
            ? 'Save failed'
            : lastSavedAt
            ? `Saved · ${lastSavedAt}`
            : 'Saved'}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="measurement-date" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
            Date
          </label>
          <input
            id="measurement-date"
            type="date"
            max={todayKey}
            value={dateInput}
            onChange={(e) => {
              setDateInput(e.target.value);
              setFormError(null);
              setFieldErrors((prev) => ({ ...prev, date: undefined }));
              setSaveState('unsaved');
            }}
            className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
          />
          {fieldErrors.date && (
            <p role="alert" className="text-[0.75rem] text-[#C87533]">
              {fieldErrors.date}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {MEASUREMENT_SITES.map((site) => (
            <div key={site.key} className="space-y-1">
              <label htmlFor={`measure-${site.key}`} className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
                {site.label}
              </label>
              <div className="relative">
                <input
                  id={`measure-${site.key}`}
                  type="text"
                  inputMode="decimal"
                  placeholder="—"
                  value={values[site.key]}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setValues((prev) => ({ ...prev, [site.key]: nextVal }));
                    setFormError(null);
                    setFieldErrors((prev) => ({ ...prev, [site.key]: undefined }));
                    setSaveState('unsaved');
                  }}
                  className={cn(
                    'w-full h-[48px] pl-3 pr-12 rounded-[12px] bg-[#17181A] border text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none',
                    fieldErrors[site.key]
                      ? 'border-[#C87533]'
                      : 'border-[#26282C] focus:border-[#C87533]'
                  )}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[0.8125rem] font-medium text-[#B5B5B5] pointer-events-none">
                  cm
                </span>
              </div>
              {fieldErrors[site.key] && (
                <p role="alert" className="text-[0.75rem] text-[#C87533]">
                  {fieldErrors[site.key]}
                </p>
              )}
            </div>
          ))}
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[0.8125rem] text-[#C87533]"
          >
            {formError}
          </div>
        )}

        <div className={cn('grid gap-3 pt-1', editingEntry ? 'grid-cols-2' : 'grid-cols-1')}>
          {editingEntry && (
            <button
              type="button"
              onClick={resetForm}
              className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]"
            >
              Cancel edit
            </button>
          )}
          <button
            type="submit"
            className="h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold"
          >
            {editingEntry ? 'Update measurement' : 'Save measurement'}
          </button>
        </div>
      </form>

      {entries.length > 0 && (
      <Reveal delay={0} className="border-t border-[#26282C] pt-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] flex items-center gap-1.5">
            <TrendingUp size={16} className="text-[#C87533]" />
            Trend ({selectedSiteMeta.label}, cm)
          </span>
          {chartData.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowTableView((prev) => !prev);
              }}
              className="min-h-[44px] h-[44px] px-3.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-1.5"
            >
              <TableIcon size={14} className="text-[#C87533]" />
              {showTableView ? 'View chart' : 'View table'}
            </button>
          )}
        </div>

        {chartData.length >= 2 && (
          <ScrollFadeStrip
            fadeColor="#17181A"
            role="tablist"
            ariaLabel="Measurement site selector"
            scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x"
          >
            {MEASUREMENT_SITES.map((site) => {
              const active = selectedSite === site.key;
              return (
                <button
                  key={site.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    haptics.light();
                    setSelectedSite(site.key);
                  }}
                  className={cn(
                    'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold border transition-colors inline-flex items-center justify-center snap-start active:scale-[0.98]',
                    active
                      ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                      : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                  )}
                >
                  {site.label}
                </button>
              );
            })}
          </ScrollFadeStrip>
        )}

        {chartData.length < 2 ? (
          <div className="py-2">
            <p className="text-[0.8125rem] text-[#B5B5B5]">
              Log at least 2 entries for {selectedSiteMeta.label} to view its cm trend.
            </p>
          </div>
        ) : showTableView ? (
          <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-x-auto max-w-full">
            <table className="w-full text-left text-[0.8125rem]">
              <thead className="border-b border-[#26282C] text-[#B5B5B5]">
                <tr>
                  <th className="py-2 px-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium text-right">{selectedSiteMeta.label} (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26282C] tabular-nums">
                {chartData.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 px-3 text-[#F2F2F0]">{row.date}</td>
                    <td className="py-2 px-3 text-right font-semibold text-[#C87533]">{row.value} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-[200px] w-full rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-2.5">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid stroke="#26282C" strokeDasharray="3 3" />
                <XAxis
                  dataKey="shortDate"
                  stroke="#9A9DA3"
                  tick={{ fill: '#9A9DA3', fontSize: 12 }}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  stroke="#9A9DA3"
                  tick={{ fill: '#9A9DA3', fontSize: 12 }}
                  tickLine={false}
                  width={48}
                  unit=" cm"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17181A',
                    borderColor: '#26282C',
                    borderRadius: '12px',
                    color: '#F2F2F0',
                    fontSize: '0.75rem',
                  }}
                  labelStyle={{ color: '#9A9DA3' }}
                  formatter={(value: any) => [`${value} cm`, selectedSiteMeta.label]}
                  labelFormatter={(label: any, payload: any[]) =>
                    payload?.[0]?.payload?.date || String(label)
                  }
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#C87533"
                  strokeWidth={2}
                  dot={{ r: 4, fill: '#C87533', stroke: '#0E0F10', strokeWidth: 1 }}
                  activeDot={{ r: 6, fill: '#C87533' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Reveal>
      )}

      <div className="border-t border-[#26282C] pt-3 space-y-2">
        <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">
          History ({entries.length})
        </h3>
        {entries.length === 0 ? (
          <p className="text-[0.8125rem] text-[#B5B5B5]">
            No data — no body measurements logged yet.
          </p>
        ) : (
          <div className="divide-y divide-[#26282C] border-t border-[#26282C]">
            {entries.map((entry, idx) => (
              <Reveal
                key={entry.id}
                index={idx}
                className="py-3 last:pb-0 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">
                    {entry.date}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(entry)}
                      aria-label={`Edit measurement for ${entry.date}`}
                      className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] flex items-center justify-center"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(confirmDeleteId === entry.id ? null : entry.id)
                      }
                      aria-label={`Delete measurement for ${entry.date}`}
                      className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#C87533] flex items-center justify-center"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MEASUREMENT_SITES.map((site) => {
                    const val = entry[site.key];
                    if (typeof val !== 'number') return null;
                    return (
                      <span
                        key={site.key}
                        className="px-2.5 py-1 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] tabular-nums text-[#F2F2F0]"
                      >
                        <span className="text-[#B5B5B5]">{site.label}: </span>
                        <span className="font-semibold text-[#C87533]">{val} cm</span>
                      </span>
                    );
                  })}
                </div>

                {confirmDeleteId === entry.id && (
                  <div className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-center justify-between gap-2">
                    <span className="text-[0.8125rem] text-[#F2F2F0]">Delete this measurement?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0] inline-flex items-center justify-center"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(entry.id)}
                        className="h-[48px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
