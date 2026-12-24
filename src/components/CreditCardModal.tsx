import { useEffect, useState } from 'react';
import { Calendar, CreditCard, Save, X } from 'lucide-react';
import { CREDIT_CARD_COLOR_PRESETS } from '../core/categories';
import {
  addDaysISO,
  formatDisplayDate,
  formatMXN,
  getCurrentLocalDateTime,
  getCycleCutoffDate,
  getCycleIdForDate,
} from '../core/financeEngine';
import type { CreditCardConfig } from '../types/finance';

interface CreditCardModalProps {
  config: CreditCardConfig;
  onSave: (next: CreditCardConfig) => void;
  onClose: () => void;
}

export function CreditCardModal({ config, onSave, onClose }: CreditCardModalProps) {
  const [nombre, setNombre] = useState(config.nombre);
  const [limite, setLimite] = useState(String(config.limiteCredito));
  const [diaCorte, setDiaCorte] = useState(String(config.diaCorte));
  const [diasAnticipacion, setDiasAnticipacion] = useState(String(config.diasAnticipacion));
  const [colorHex, setColorHex] = useState(config.colorHex);
  const [descuentoAutomatico, setDescuentoAutomatico] = useState(config.descuentoAutomatico);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const parsedLimite = Number(limite);
  const parsedCorte = Number(diaCorte);
  const parsedAnt = Number(diasAnticipacion);

  const previewCorte =
    Number.isFinite(parsedCorte) && parsedCorte >= 1 && parsedCorte <= 31
      ? Math.round(parsedCorte)
      : config.diaCorte;
  const previewAnt =
    Number.isFinite(parsedAnt) && parsedAnt >= 0 && parsedAnt <= 15
      ? Math.round(parsedAnt)
      : config.diasAnticipacion;

  const todayISO = getCurrentLocalDateTime().fecha;
  const previewCycle = getCycleIdForDate(todayISO, previewCorte);
  const previewCutoffDate = getCycleCutoffDate(previewCycle, previewCorte);
  const previewTriggerDate = addDaysISO(previewCutoffDate, -previewAnt);
  const previewRegenDate = addDaysISO(previewCutoffDate, 1);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = nombre.trim();
    if (!cleanName) {
      setError('Ingresa un nombre para identificar tu tarjeta.');
      return;
    }
    if (!Number.isFinite(parsedLimite) || parsedLimite <= 0) {
      setError('El límite de crédito debe ser mayor a $0.00.');
      return;
    }
    if (!Number.isInteger(parsedCorte) || parsedCorte < 1 || parsedCorte > 31) {
      setError('El día de corte debe ser un número entero entre 1 y 31.');
      return;
    }
    if (!Number.isInteger(parsedAnt) || parsedAnt < 0 || parsedAnt > 15) {
      setError('Los días de anticipación deben estar entre 0 y 15.');
      return;
    }

    onSave({
      nombre: cleanName.slice(0, 40),
      limiteCredito: Math.round(parsedLimite * 100) / 100,
      diaCorte: parsedCorte,
      diasAnticipacion: parsedAnt,
      colorHex: /^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#0891b2',
      descuentoAutomatico,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="credit-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b border-slate-100 px-6 py-4"
          style={{ borderTopWidth: '4px', borderTopColor: colorHex }}
        >
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-5 w-5" style={{ color: colorHex }} />
            <h2 id="credit-modal-title" className="text-base font-semibold text-slate-900">
              Configurar Tarjeta de Crédito
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Nombre de la tarjeta
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                setError(null);
              }}
              maxLength={40}
              placeholder="Ej. BBVA Vive"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Límite fijo ($ MXN)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={limite}
                onChange={(e) => {
                  setLimite(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Día de corte (1–31)
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="31"
                value={diaCorte}
                onChange={(e) => {
                  setDiaCorte(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Días antes (aviso/cargo)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="15"
                value={diasAnticipacion}
                onChange={(e) => {
                  setDiasAnticipacion(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-600">
              Color de la línea lateral y encabezado
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {CREDIT_CARD_COLOR_PRESETS.map((preset) => {
                const selected = colorHex.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setColorHex(preset.hex)}
                    title={preset.label}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      selected ? 'scale-110 border-slate-900 shadow-sm' : 'border-white shadow'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                    aria-label={preset.label}
                  />
                );
              })}
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span>{colorHex.toUpperCase()}</span>
              </label>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <input
              type="checkbox"
              checked={descuentoAutomatico}
              onChange={(e) => setDescuentoAutomatico(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
            <span className="text-xs leading-relaxed text-slate-700">
              <strong className="font-semibold text-slate-900">
                Descontar automáticamente de Cuenta Bancaria
              </strong>{' '}
              {previewAnt} {previewAnt === 1 ? 'día antes' : 'días antes'} del corte y regenerar el
              crédito disponible al día siguiente del corte.
            </span>
          </label>

          <div className="rounded-xl border border-cyan-100 bg-cyan-50/70 p-3.5 text-xs text-slate-700">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-cyan-900">
              <Calendar className="h-3.5 w-3.5" />
              Vista previa del ciclo actual
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-3">
              <div>
                <span className="text-slate-500">Descuento banco:</span>{' '}
                <strong className="text-slate-900">{formatDisplayDate(previewTriggerDate)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Fecha de corte:</span>{' '}
                <strong className="text-slate-900">{formatDisplayDate(previewCutoffDate)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Se regenera:</span>{' '}
                <strong className="text-slate-900">{formatDisplayDate(previewRegenDate)}</strong>
              </div>
            </div>
            {Number.isFinite(parsedLimite) && parsedLimite > 0 && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                Límite configurado: {formatMXN(parsedLimite)}. En meses de 28, 29 o 30 días, un corte
                en día 31 se ajusta automáticamente al último día del mes.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: colorHex }}
            >
              <Save className="h-4 w-4" />
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}