import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Upload,
} from 'lucide-react';
import {
  exportJSON,
  exportMarkdown,
  exportTXT,
  parseBackupContent,
  type ExportContext,
} from '../services/dataExchangeService';
import { generateStatementPDF } from '../services/pdfReportService';
import type { CreditCardConfig, ImportMode, ImportResult, Transaction } from '../types/finance';

interface ExportImportBarProps {
  exportContext: ExportContext;
  onImport: (
    transactions: Transaction[],
    mode: ImportMode,
    creditCardConfig?: CreditCardConfig,
    version?: 1 | 2
  ) => ImportResult;
}

export function ExportImportBar({ exportContext, onImport }: ExportImportBarProps) {
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const parsed = parseBackupContent(content, file.name);
      const result = onImport(
        parsed.transactions,
        importMode,
        parsed.creditCardConfig,
        parsed.version
      );
      setStatus({
        kind: 'ok',
        text: `Importación lista (${importMode === 'replace' ? 'reemplazo' : 'combinación'}): +${result.added} nuevos, ${result.updated} actualizados${
          result.configApplied ? ' · configuración de tarjeta restaurada' : ''
        }.`,
      });
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'No se pudo leer el archivo de respaldo.',
      });
    }
  };

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Exportar histórico:
          </span>

          <button
            type="button"
            onClick={() => exportMarkdown(exportContext)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <FileText className="h-3.5 w-3.5" />
            .MD
          </button>

          <button
            type="button"
            onClick={() => exportJSON(exportContext)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
          >
            <FileJson className="h-3.5 w-3.5" />
            .JSON
          </button>

          <button
            type="button"
            onClick={() => exportTXT(exportContext)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            .TXT
          </button>

          <button
            type="button"
            onClick={() => generateStatementPDF(exportContext)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700"
          >
            <FileText className="h-3.5 w-3.5" />
            Estado de Cuenta PDF
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as ImportMode)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="merge">Combinar sin duplicar</option>
            <option value="replace">Reemplazar todo</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.json,.txt"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar respaldo (.MD / .JSON / .TXT)
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2 text-xs ${
            status.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {status.kind === 'ok' && <CheckCircle2 className="h-4 w-4" />}
            {status.text}
          </span>
          <button
            type="button"
            onClick={() => setStatus(null)}
            className="font-semibold underline"
          >
            Cerrar
          </button>
        </div>
      )}
    </section>
  );
}