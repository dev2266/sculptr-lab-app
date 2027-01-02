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
import {
  computeBMI,
  convertCmToInches,
  convertInchesToCm,
  getAdultBMICategory,
} from '../lib/calculations';
import { useSettings } from '../contexts/SettingsContext';
import { cn } from '../lib/utils';
import { haptics } from '../lib/haptics';
import { useToast } from '../contexts/ToastContext';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';

export const BodyMeasurementsSection: React.FC = () => {
  const { showToast } = useToast();
  const { settings, updateSettings } = useSettings();
  const todayKey = toLocalDateKey(new Date());

  const [entries, setEntries] = useState<BodyMeasurementEntry[]>([]);
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [heightInput, setHeightInput] = useState<string>(() =>
    typeof settings?.heightCm === 'number' && settings.heightCm > 0 ? String(settings.heightCm) : ''
  );
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);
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
    const [list, recovery] = await Promise.all([
      dbService.getBodyMeasurements(),
      dbService.getRecovery(toLocalDateKey(new Date())),
    ]);
    setEntries(list);
    if (list.length > 0) {
      setSaveState((prev) => (prev === 'idle' ? 'saved' : prev));
    }
    const w =
      recovery && Number.isFinite(recovery.bodyWeightKg) && recovery.bodyWeightKg > 0
        ? recovery.bodyWeightKg
        : typeof settings?.bodyWeightKg === 'number' && settings.bodyWeightKg > 0
        ? settings.bodyWeightKg
        : null;
    setLatestWeightKg(w);
  };

  useEffect(() => {
    if (typeof settings?.heightCm === 'number' && settings.heightCm > 0) {
      setHeightInput(
        unit === 'cm' ? String(settings.heightCm) : String(convertCmToInches(settings.heightCm))
      );
    }
  }, [settings?.heightCm, unit]);

  useEffect(() => {
    loadMeasurements();
    const handleSync = () => {
      loadMeasurements();
    };
    window.addEventListener('sculptr-data-changed', handleSync);
    return () => window.removeEventListener('sculptr-data-changed', handleSync);
  }, [settings?.bodyWeightKg]);

  const handleUnitToggle = (nextUnit: 'cm' | 'in') => {
    if (nextUnit === unit) return;
    haptics.light();
    setValues((prev) => {
      const converted = { ...prev };
      for (const site of MEASUREMENT_SITES) {
        const num = parseFloat(prev[site.key]);
        if (Number.isFinite(num) && num > 0) {
          converted[site.key] =
            nextUnit === 'in' ? String(convertCmToInches(num)) : String(convertInchesToCm(num));
        }
      }
      return converted;
    });
    const hNum = parseFloat(heightInput);
    if (Number.isFinite(hNum) && hNum > 0) {
      setHeightInput(
        nextUnit === 'in' ? String(convertCmToInches(hNum)) : String(convertInchesToCm(hNum))
      );
    }
    setUnit(nextUnit);
    setFormError(null);
    setFieldErrors({});
  };

  const handleHeightBlur = async () => {
    const trimmed = heightInput.trim();
    if (!trimmed) return;
    const rawNum = parseFloat(trimmed);
    if (!Number.isFinite(rawNum) || rawNum <= 0) return;
    const cm = unit === 'in' ? convertInchesToCm(rawNum) : Math.round(rawNum * 10) / 10;
    if (cm < 100 || cm > 250) {
      showToast('Height must be between 100 and 250 cm (39.4–98.4 in).', 'error');
      return;
    }
    await updateSettings({ heightCm: cm });
  };

  const resetForm = () => {
    setDateInput(toLocalDateKey(new Date()));
    setValues({ waist: '', chest: '', arms: '', thighs: '', neck: '' });
    setEditingEntry(null);
    setFormError(null);
    setFieldErrors({});
  };

  const toCmInputString = (raw: string): string => {
    const trimmed = raw.trim();
    if (trimmed === '') return '';
    if (unit === 'cm') return trimmed;
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return trimmed;
    return String(convertInchesToCm(num));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentTodayKey = toLocalDateKey(new Date());
    const result = validateMeasurementInput(
      {
        date: dateInput,
        waist: toCmInputString(values.waist),
        chest: toCmInputString(values.chest),
        arms: toCmInputString(values.arms),
        thighs: toCmInputString(values.thighs),
        neck: toCmInputString(values.neck),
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
    const fmt = (cmVal?: number) => {
      if (typeof cmVal !== 'number') return '';
      return unit === 'in' ? String(convertCmToInches(cmVal)) : String(cmVal);
    };
    setValues({
      waist: fmt(entry.waist),
      chest: fmt(entry.chest),
      arms: fmt(entry.arms),
      thighs: fmt(entry.thighs),
      neck: fmt(entry.neck),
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

  const sortedEntriesChrono = useMemo(() => {
    return [...entries].sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return cmp !== 0 ? cmp : (a.timestamp || 0) - (b.timestamp || 0);
    });
  }, [entries]);

  const prevSiteValuesById = useMemo(() => {
    const map: Record<string, Partial<Record<MeasurementSite, number>>> = {};
    const lastSeen: Partial<Record<MeasurementSite, number>> = {};
    for (const entry of sortedEntriesChrono) {
      map[entry.id] = {};
      for (const site of MEASUREMENT_SITES) {
        const val = entry[site.key];
        if (typeof val === 'number') {
          if (typeof lastSeen[site.key] === 'number') {
            map[entry.id][site.key] = Math.round((val - (lastSeen[site.key] as number)) * 10) / 10;
          }
          lastSeen[site.key] = val;
        }
      }
    }
    return map;
  }, [sortedEntriesChrono]);

  const chartData = useMemo(() => {
    return sortedEntriesChrono
      .filter((entry) => typeof entry[selectedSite] === 'number' && Number.isFinite(entry[selectedSite]))
      .map((entry) => ({
        id: entry.id,
        date: entry.date,
        shortDate: entry.date.slice(5),
        value: entry[selectedSite] as number,
      }));
  }, [sortedEntriesChrono, selectedSite]);

  const parsedHeightCm = useMemo(() => {
    const num = parseFloat(heightInput);
    if (!Number.isFinite(num) || num <= 0) return settings?.heightCm ?? null;
    const cm = unit === 'in' ? convertInchesToCm(num) : num;
    return cm >= 100 && cm <= 250 ? cm : settings?.heightCm ?? null;
  }, [heightInput, unit, settings?.heightCm]);

  const bmiValue = computeBMI(latestWeightKg, parsedHeightCm);
  const bmiCategory = bmiValue !== null ? getAdultBMICategory(bmiValue) : null;

  return (
    <section className="w-full h-full rounded-[20px] glass-card p-4 lg:p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0] flex items-center gap-2">
            <Ruler size={18} className="text-[#E8964F]" />
            Body measurements
          </h2>
          <p className="text-[12px] text-[#AEB4BD] mt-0.5">
            Track circumference ({unit === 'cm' ? 'centimetres' : 'inches → saved as cm'})
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-full glass-lite p-0.5" role="group" aria-label="Measurement unit">
            {(['cm', 'in'] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => handleUnitToggle(u)}
                className={cn(
                  'min-h-[34px] h-[34px] min-w-[44px] px-3 rounded-full text-[12px] font-semibold glass-press cursor-pointer',
                  UI_TOKENS.hitY,
                  unit === u ? 'glass-primary-cta rounded-full !text-[#0E0F10]' : 'text-[#C9CED6] hover:text-[#F2F2F0]'
                )}
              >
                {u}
              </button>
            ))}
          </div>
          <span
            role="status"
            aria-live="polite"
            className={cn(
              'h-[28px] px-2.5 rounded-full text-[0.75rem] font-medium inline-flex items-center shrink-0 tabular-nums glass-lite',
              saveState === 'unsaved' || saveState === 'saving' || saveState === 'error'
                ? '!border-[#C87533]/75 text-[#E8964F]'
                : 'text-[#AEB4BD]'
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
      </div>

      {/* Height & WHO Adult BMI reference */}
      <div className="rounded-[14px] glass-dense p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-[140px]">
          <label htmlFor="body-height-input" className="text-[13px] font-medium text-[#C9CED6] shrink-0">
            Height ({unit})
          </label>
          <input
            id="body-height-input"
            type="text"
            inputMode="decimal"
            placeholder={unit === 'cm' ? '175' : '68.9'}
            value={heightInput}
            onChange={(e) => setHeightInput(e.target.value)}
            onBlur={handleHeightBlur}
            className="w-[80px] h-[44px] min-h-[44px] px-2 rounded-[14px] glass-input-opaque focus:outline-none text-center text-[14px] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#AEB4BD]"
          />
        </div>
        <div className="text-right ml-auto">
          <div className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
            BMI: {bmiValue !== null ? `${bmiValue} (${bmiCategory})` : '—'}
          </div>
          <div className="text-[0.75rem] text-[#AEB4BD]">
            WHO adult BMI · does not distinguish muscle from fat
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="measurement-date" className="text-[0.8125rem] font-medium text-[#AEB4BD] block">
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
            className={cn(UI_TOKENS.inputOpaque, 'w-full')}
          />
          {fieldErrors.date && (
            <p role="alert" className="text-[0.75rem] text-[#E8964F]">
              {fieldErrors.date}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {MEASUREMENT_SITES.map((site) => (
            <div key={site.key} className="space-y-1">
              <label htmlFor={`measure-${site.key}`} className="text-[0.8125rem] font-medium text-[#AEB4BD] block">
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
                    UI_TOKENS.inputOpaque,
                    'w-full pl-3 pr-12 font-semibold tabular-nums',
                    fieldErrors[site.key] && '!border-[#E8964F]'
                  )}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[0.8125rem] font-medium text-[#AEB4BD] pointer-events-none">
                  {unit}
                </span>
              </div>
              {fieldErrors[site.key] && (
                <p role="alert" className="text-[0.75rem] text-[#E8964F]">
                  {fieldErrors[site.key]}
                </p>
              )}
            </div>
          ))}
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3 rounded-[16px] glass-dense !border-[#E8964F] text-[0.8125rem] text-[#E8964F]"
          >
            {formError}
          </div>
        )}

        <div className={cn('grid gap-3 pt-1', editingEntry ? 'grid-cols-2' : 'grid-cols-1')}>
          {editingEntry && (
            <button
              type="button"
              onClick={resetForm}
              className={UI_TOKENS.secondaryBtnNested}
            >
              Cancel edit
            </button>
          )}
          <button
            type="submit"
            className={UI_TOKENS.primaryBtn}
          >
            {editingEntry ? 'Update measurement' : 'Save measurement'}
          </button>
        </div>
      </form>

      {entries.length > 0 && (
      <Reveal delay={0} className="border-t border-white/[0.12] pt-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] flex items-center gap-1.5">
            <TrendingUp size={16} className="text-[#E8964F]" />
            Trend ({selectedSiteMeta.label}, cm)
          </span>
          {chartData.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowTableView((prev) => !prev);
              }}
              className="min-h-[44px] h-[44px] px-3.5 rounded-full glass-chip glass-press text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-1.5"
            >
              <TableIcon size={14} className="text-[#E8964F]" />
              {showTableView ? 'View chart' : 'View table'}
            </button>
          )}
        </div>

        {chartData.length >= 2 && (
          <ScrollFadeStrip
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
                    'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold glass-press inline-flex items-center justify-center snap-start',
                    active
                      ? 'glass-primary-cta rounded-full !text-[#0E0F10]'
                      : 'glass-chip text-[#AEB4BD] hover:text-[#F2F2F0]'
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
            <p className="text-[0.8125rem] text-[#AEB4BD]">
              Log at least 2 entries for {selectedSiteMeta.label} to view its cm trend.
            </p>
          </div>
        ) : showTableView ? (
          <div className="rounded-[16px] glass-dense overflow-x-auto max-w-full">
            <table className="w-full text-left text-[0.8125rem]">
              <thead className="border-b border-white/[0.12] text-[#AEB4BD]">
                <tr>
                  <th className="py-2 px-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium text-right">{selectedSiteMeta.label} (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08] tabular-nums">
                {chartData.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 px-3 text-[#F2F2F0]">{row.date}</td>
                    <td className="py-2 px-3 text-right font-semibold text-[#E8964F]">{row.value} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-[200px] w-full rounded-[16px] glass-dense p-2.5">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="shortDate"
                  stroke="#AEB4BD"
                  tick={{ fill: '#AEB4BD', fontSize: 12 }}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  stroke="#AEB4BD"
                  tick={{ fill: '#AEB4BD', fontSize: 12 }}
                  tickLine={false}
                  width={48}
                  unit=" cm"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(14, 14, 18, 0.92)',
                    borderColor: 'rgba(255, 255, 255, 0.18)',
                    borderRadius: '16px',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                    color: '#F2F2F0',
                    fontSize: '0.75rem',
                  }}
                  labelStyle={{ color: '#AEB4BD' }}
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
                  dot={{ r: 4, fill: '#E8964F', stroke: '#0E0F10', strokeWidth: 1 }}
                  activeDot={{ r: 6, fill: '#E8964F' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Reveal>
      )}

      <div className="border-t border-white/[0.12] pt-3 space-y-2">
        <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">
          History ({entries.length})
        </h3>
        {entries.length === 0 ? (
          <div className="flex items-center gap-2 text-[13px] text-[#AEB4BD]">
            <Ruler size={16} className="text-[#AEB4BD] shrink-0" aria-hidden="true" />
            <p>No measurements logged yet. Save above to track circumference trends.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.10] border-t border-white/[0.10]">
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
                      className={cn(UI_TOKENS.iconCircleNested, 'text-[#AEB4BD] hover:text-[#F2F2F0]')}
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(confirmDeleteId === entry.id ? null : entry.id)
                      }
                      aria-label={`Delete measurement for ${entry.date}`}
                      className={cn(UI_TOKENS.iconCircleNested, 'text-[#AEB4BD] hover:text-[#E8964F]')}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MEASUREMENT_SITES.map((site) => {
                    const val = entry[site.key];
                    if (typeof val !== 'number') return null;
                    const delta = prevSiteValuesById[entry.id]?.[site.key];
                    const deltaStr =
                      typeof delta === 'number' && delta !== 0
                        ? ` (${delta > 0 ? '+' : ''}${delta} cm)`
                        : '';
                    return (
                      <span
                        key={site.key}
                        className="px-2.5 py-1 rounded-full glass-lite text-[0.75rem] tabular-nums text-[#F2F2F0]"
                      >
                        <span className="text-[#AEB4BD]">{site.label}: </span>
                        <span className="font-semibold text-[#E8964F]">{val} cm</span>
                        {deltaStr && <span className="text-[#AEB4BD]">{deltaStr}</span>}
                      </span>
                    );
                  })}
                </div>

                {confirmDeleteId === entry.id && (
                  <div className="p-3 rounded-[16px] glass-dense !border-[#C87533]/75 flex items-center justify-between gap-2">
                    <span className="text-[0.8125rem] text-[#F2F2F0]">Delete this measurement?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={cn(UI_TOKENS.secondaryBtnNested, 'px-3')}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(entry.id)}
                        className={cn(UI_TOKENS.primaryBtn, 'px-3')}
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
