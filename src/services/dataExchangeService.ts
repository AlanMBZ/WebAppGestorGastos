import {
  formatDisplayDate,
  formatMXN,
  getCurrentLocalDateTime,
  sanitizeCreditCardConfig,
  sanitizeTransaction,
} from '../core/financeEngine';
import type {
  AccountSummary,
  BackupPayloadV2,
  CategoryBreakdown,
  CreditCardConfig,
  CreditCardSummary,
  StatementLedgerRow,
  Transaction,
} from '../types/finance';

export interface ExportContext {
  transactions: Transaction[];
  creditCardConfig: CreditCardConfig;
  creditSummary: CreditCardSummary;
  bankSummary: AccountSummary;
  walletSummary: AccountSummary;
  consolidatedLiquidity: number;
  totalOperationalExpenses: number;
  bankLedger: StatementLedgerRow[];
  walletLedger: StatementLedgerRow[];
  creditLedger: StatementLedgerRow[];
  categoryBreakdown: CategoryBreakdown[];
}

export interface ParsedBackup {
  transactions: Transaction[];
  creditCardConfig?: CreditCardConfig;
  version: 1 | 2;
}

const MD_START = '<!-- DATA_BACKUP_JSON_START';
const MD_END = 'DATA_BACKUP_JSON_END -->';
const TXT_MARKER = '###JSON_PAYLOAD###';

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildPayloadV2(
  transactions: Transaction[],
  creditCardConfig: CreditCardConfig
): BackupPayloadV2 {
  return {
    version: 2,
    exportadoEl: new Date().toISOString(),
    totalRegistros: transactions.length,
    configuracionTarjeta: sanitizeCreditCardConfig(creditCardConfig),
    movimientos: transactions,
  };
}

function formatDateStamp(): string {
  return getCurrentLocalDateTime().fecha;
}

export function exportJSON(ctx: ExportContext): void {
  const payload = buildPayloadV2(ctx.transactions, ctx.creditCardConfig);
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `estado-cuenta-${formatDateStamp()}.json`,
    'application/json;charset=utf-8'
  );
}

export function exportMarkdown(ctx: ExportContext): void {
  const { fecha, hora } = getCurrentLocalDateTime();
  const payload = buildPayloadV2(ctx.transactions, ctx.creditCardConfig);

  const ledgerToMd = (
    rows: StatementLedgerRow[],
    amountHeader: string,
    balHeader: string
  ): string => {
    if (rows.length === 0) return '_Sin movimientos registrados._\n';
    const head = `| Fecha | Concepto | Categoría | ${amountHeader} | ${balHeader} |\n| :--- | :--- | :--- | ---: | ---: |`;
    const body = rows
      .map(
        (r) =>
          `| ${formatDisplayDate(r.fecha)} | ${r.concepto.replace(/\|/g, '/')}${
            r.esAutomatico ? ' [AUTO]' : ''
          } | ${r.categoria} | ${r.efecto >= 0 ? '+' : ''}${formatMXN(
            r.efecto
          )} | ${formatMXN(r.saldoAcumulado)} |`
      )
      .join('\n');
    return `${head}\n${body}\n`;
  };

  const md = [
    '# Control Financiero y Estado de Cuenta',
    '',
    `> Generado el ${formatDisplayDate(fecha)} a las ${hora}`,
    '',
    '## Resumen General',
    `- **Cuenta Bancaria:** ${formatMXN(ctx.bankSummary.saldoActual)}`,
    `- **Cartera (Efectivo):** ${formatMXN(ctx.walletSummary.saldoActual)}`,
    `- **${ctx.creditCardConfig.nombre} (Disponible):** ${formatMXN(
      ctx.creditSummary.saldoDisponible
    )} / ${formatMXN(ctx.creditSummary.limiteCredito)} (Usado: ${formatMXN(
      ctx.creditSummary.saldoUtilizadoCiclo
    )} · Corte día ${ctx.creditCardConfig.diaCorte} · Próximo: ${formatDisplayDate(
      ctx.creditSummary.fechaProximoCorte
    )})`,
    `- **Liquidez Consolidada:** ${formatMXN(ctx.consolidatedLiquidity)}`,
    `- **Gasto Operativo Total:** ${formatMXN(ctx.totalOperationalExpenses)}`,
    '',
    '## Estado de Cuenta: Cuenta Bancaria',
    ledgerToMd(ctx.bankLedger, 'Monto', 'Saldo'),
    '',
    '## Estado de Cuenta: Cartera (Efectivo)',
    ledgerToMd(ctx.walletLedger, 'Monto', 'Saldo'),
    '',
    `## Estado de Cuenta: ${ctx.creditCardConfig.nombre}`,
    ledgerToMd(ctx.creditLedger, 'Cargo / Pago', 'Disponible'),
    '',
    MD_START,
    JSON.stringify(payload),
    MD_END,
    '',
  ].join('\n');

  triggerDownload(
    md,
    `estado-cuenta-${formatDateStamp()}.md`,
    'text/markdown;charset=utf-8'
  );
}

export function exportTXT(ctx: ExportContext): void {
  const { fecha, hora } = getCurrentLocalDateTime();
  const payload = buildPayloadV2(ctx.transactions, ctx.creditCardConfig);

  const ledgerToTxt = (rows: StatementLedgerRow[], label: string): string => {
    if (rows.length === 0) return `  (Sin movimientos)\n`;
    return rows
      .map(
        (r) =>
          `  ${formatDisplayDate(r.fecha)} | ${r.concepto}${
            r.esAutomatico ? ' [AUTO]' : ''
          } | ${r.categoria} | ${r.efecto >= 0 ? '+' : ''}${formatMXN(
            r.efecto
          )} | ${label}: ${formatMXN(r.saldoAcumulado)}`
      )
      .join('\n');
  };

  const txt = [
    '========================================',
    'CONTROL FINANCIERO Y ESTADO DE CUENTA',
    `Generado: ${formatDisplayDate(fecha)} ${hora}`,
    '========================================',
    `Cuenta Bancaria:            ${formatMXN(ctx.bankSummary.saldoActual)}`,
    `Cartera (Efectivo):         ${formatMXN(ctx.walletSummary.saldoActual)}`,
    `${ctx.creditCardConfig.nombre} (Disponible): ${formatMXN(
      ctx.creditSummary.saldoDisponible
    )} / ${formatMXN(ctx.creditSummary.limiteCredito)}`,
    `  Usado ciclo actual:       ${formatMXN(ctx.creditSummary.saldoUtilizadoCiclo)}`,
    `  Día de corte:             ${ctx.creditCardConfig.diaCorte} (Próx: ${formatDisplayDate(
      ctx.creditSummary.fechaProximoCorte
    )})`,
    `Liquidez Consolidada:       ${formatMXN(ctx.consolidatedLiquidity)}`,
    `Gasto Operativo Total:      ${formatMXN(ctx.totalOperationalExpenses)}`,
    '',
    '--- CUENTA BANCARIA ---',
    ledgerToTxt(ctx.bankLedger, 'Saldo'),
    '',
    '--- CARTERA (EFECTIVO) ---',
    ledgerToTxt(ctx.walletLedger, 'Saldo'),
    '',
    `--- ${ctx.creditCardConfig.nombre.toUpperCase()} ---`,
    ledgerToTxt(ctx.creditLedger, 'Disponible'),
    '',
    TXT_MARKER,
    JSON.stringify(payload),
  ].join('\n');

  triggerDownload(
    txt,
    `estado-cuenta-${formatDateStamp()}.txt`,
    'text/plain;charset=utf-8'
  );
}

function extractParsedObject(parsed: unknown): ParsedBackup {
  if (Array.isArray(parsed)) {
    const txs = parsed
      .map((item) => sanitizeTransaction(item))
      .filter((item): item is Transaction => item !== null);
    return { transactions: txs, version: 1 };
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const rawList = Array.isArray(obj.movimientos)
      ? obj.movimientos
      : Array.isArray(obj.transactions)
        ? obj.transactions
        : null;

    if (!rawList) {
      throw new Error('El respaldo no contiene una lista válida de movimientos.');
    }

    const txs = rawList
      .map((item) => sanitizeTransaction(item))
      .filter((item): item is Transaction => item !== null);

    const hasConfig = obj.configuracionTarjeta && typeof obj.configuracionTarjeta === 'object';
    return {
      transactions: txs,
      ...(hasConfig
        ? { creditCardConfig: sanitizeCreditCardConfig(obj.configuracionTarjeta) }
        : {}),
      version: hasConfig || obj.version === 2 ? 2 : 1,
    };
  }

  throw new Error('Formato JSON no reconocido.');
}

export function parseBackupContent(rawText: string, fileName: string): ParsedBackup {
  const lower = fileName.toLowerCase();
  const trimmed = rawText.trim();

  if (lower.endsWith('.md') || trimmed.includes(MD_START)) {
    const startIdx = rawText.indexOf(MD_START);
    const endIdx = rawText.indexOf(MD_END);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error('El archivo .MD no contiene el bloque de respaldo válido.');
    }
    const jsonSlice = rawText.slice(startIdx + MD_START.length, endIdx).trim();
    return extractParsedObject(JSON.parse(jsonSlice));
  }

  if (lower.endsWith('.txt') || trimmed.includes(TXT_MARKER)) {
    const markerIdx = rawText.indexOf(TXT_MARKER);
    if (markerIdx === -1) {
      throw new Error('El archivo .TXT no contiene el bloque JSON de respaldo.');
    }
    const jsonSlice = rawText.slice(markerIdx + TXT_MARKER.length).trim();
    return extractParsedObject(JSON.parse(jsonSlice));
  }

  return extractParsedObject(JSON.parse(trimmed));
}