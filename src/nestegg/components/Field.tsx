import { useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { useLocale } from "../i18n";

interface FieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: ReactNode;
}

function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(value)) return value;
  const decimals = step < 1 ? Math.max(0, Math.ceil(-Math.log10(step))) : 0;
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(decimals));
}

export function Field({ label, value, onChange, suffix, min, max, step = 1, hint }: FieldProps) {
  const { t } = useLocale();
  // 金額欄（step>=100）顯示千分位 1,000,000，打字中保留原文不干預
  const grouped = step >= 100;
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (Number.isFinite(value)
    ? grouped ? Math.round(value).toLocaleString("zh-TW") : String(value)
    : "");
  const clamp = (next: number): number => {
    let result = next;
    if (min !== undefined) result = Math.max(min, result);
    if (max !== undefined) result = Math.min(max, result);
    return result;
  };
  const nudge = (direction: 1 | -1) => {
    const base = Number.isFinite(value) ? value : (min ?? 0);
    onChange(clamp(roundToStep(base + direction * step, step)));
  };
  return (
    <label className={suffix ? "field field-with-suffix" : "field"}>
      <span className="field-label">{label}</span>
      <span className="field-control has-stepper">
        <button type="button" className="stepper-button" onClick={(event) => { event.preventDefault(); nudge(-1); }} aria-label={t.common.stepDown(label)} tabIndex={-1}><Minus aria-hidden="true" /></button>
        <input
          type={grouped ? "text" : "number"}
          inputMode={step < 1 ? "decimal" : "numeric"}
          value={display}
          min={min}
          max={max}
          step={step}
          onChange={(event) => {
            const raw = event.target.value.replace(/,/g, "");
            if (grouped) setDraft(event.target.value);
            onChange(raw === "" || raw === "-" ? Number.NaN : Number(raw));
          }}
          onBlur={() => {
            setDraft(null);
            // 離開欄位時才箝制：打字中不干預（例如退休年齡 min 是現年＋1，逐字箝制會讓人打不出 65），
            // 但離開後超限值不應留存（現年 5 歲、報酬率 100% 照算，2026-11-16 稽核）
            if (Number.isFinite(value)) {
              const clamped = clamp(value);
              if (clamped !== value) onChange(clamped);
            }
          }}
        />
        <button type="button" className="stepper-button" onClick={(event) => { event.preventDefault(); nudge(1); }} aria-label={t.common.stepUp(label)} tabIndex={-1}><Plus aria-hidden="true" /></button>
      </span>
      {suffix && <span className="field-suffix-outside">{suffix}</span>}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
