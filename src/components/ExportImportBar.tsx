import { useRef, useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, FileText, Upload } from 'lucide-react';
import { dataExchangeService } from '../services/dataExchangeService';
import { pdfReportService } from '../services/pdfReportService';
import { Transaction } from '../types/finance';

interface ExportImportBarProps {
  transactions: Transaction[];
  onImport: (incoming: Transaction[], mode: 'merge' | 'replace') => number;
}

interface FeedbackState {
  text: string;
  isError: boolean;
}

export function ExportImportBar({ transactions, onImport }: ExportImportBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const { transactions: parsed, skipped } = dataExchangeService.parseImportedFile(content);
      const count = onImport(parsed, importMode);
      const skippedNote =
        skipped > 0
          ? ` (${skipped} registro${skipped === 1 ? '' : 's'} inválido${skipped === 1 ? '' : 's'} omitido${skipped === 1 ? '' : 's'}).`
          : '';

      setFeedback({
        text:
          importMode === 'replace'
            ? `Se cargaron ${count} movimientos reemplazando el historial actual.${skippedNote}`
            : `Se importaron ${count} movimientos nuevos sin duplicar registros existentes.${skippedNote}`,
        isError: false,
      });
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : 'Error al leer el archivo.',
        isError: true,
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Exportar histórico:
          </span>

          <button
            type="button"
            onClick={() => dataExchangeService.exportMarkdown(transactions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-4 w-4 text-indigo-600" />
            <span>.MD</span>
          </button>

          <button
            type="button"
            onClick={() => dataExchangeService.exportJSON(transactions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-4 w-4 text-amber-600" />
            <span>.JSON</span>
          </button>

          <button
            type="button"
            onClick={() => dataExchangeService.exportTXT(transactions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <FileText className="h-4 w-4 text-slate-600" />
            <span>.TXT</span>
          </button>

          <button
            type="button"
            onClick={() => pdfReportService.generateStatementPDF(transactions)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Estado de Cuenta PDF</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="merge">Combinar sin duplicar</option>
            <option value="replace">Reemplazar todo</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.md,.txt"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar respaldo (.MD / .JSON / .TXT)</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p
          className={`mt-2.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
            feedback.isError ? 'bg-rose-50 text-rose-800' : 'bg-blue-50 text-blue-800'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}