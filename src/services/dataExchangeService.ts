import {
  calculateAccountSummary,
  getCurrentLocalDateTime,
  groupExpensesByCategory,
  sanitizeTransaction,
} from '../core/financeEngine';
import { AccountType, Transaction } from '../types/finance';

export interface ImportResult {
  transactions: Transaction[];
  skipped: number;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

const accountLabel = (account: AccountType) =>
  account === 'banco' ? 'Cuenta Bancaria' : 'Cartera';

const escapeMdCell = (value: string) =>
  value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|');

const downloadBlob = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const dataExchangeService = {
  exportJSON(transactions: Transaction[]): void {
    const { fecha } = getCurrentLocalDateTime();
    const payload = {
      version: 1,
      exportadoEl: new Date().toISOString(),
      totalRegistros: transactions.length,
      movimientos: transactions,
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `estado-cuenta-historico-${fecha}.json`,
      'application/json'
    );
  },

  exportMarkdown(transactions: Transaction[]): void {
    const { fecha } = getCurrentLocalDateTime();
    const banco = calculateAccountSummary(transactions, 'banco');
    const cartera = calculateAccountSummary(transactions, 'cartera');
    const categorias = groupExpensesByCategory(transactions);

    const ordenados = [...transactions]
      .map((tx, idx) => ({ tx, idx }))
      .sort((a, b) => {
        const cmp = `${b.tx.fecha} ${b.tx.hora ?? '00:00'}`.localeCompare(
          `${a.tx.fecha} ${a.tx.hora ?? '00:00'}`
        );
        return cmp !== 0 ? cmp : b.idx - a.idx;
      })
      .map(({ tx }) => tx);

    const lines: string[] = [
      `# Estado de Cuenta Personal (Histórico Completo)`,
      `> **Fecha de exportación:** ${fecha} | **Total de movimientos:** ${transactions.length}`,
      ``,
      `## 1. Resumen de Liquidez`,
      `| Cuenta | Ingresos | Egresos | Transferencias Netas | Saldo Actual |`,
      `| :--- | ---: | ---: | ---: | ---: |`,
      `| **Cuenta Bancaria** | ${formatCurrency(banco.ingresos)} | ${formatCurrency(banco.egresos)} | ${formatCurrency(banco.transferenciasRecibidas - banco.transferenciasEnviadas)} | **${formatCurrency(banco.saldoActual)}** |`,
      `| **Cartera (Efectivo)** | ${formatCurrency(cartera.ingresos)} | ${formatCurrency(cartera.egresos)} | ${formatCurrency(cartera.transferenciasRecibidas - cartera.transferenciasEnviadas)} | **${formatCurrency(cartera.saldoActual)}** |`,
      `| **Consolidado Total** | **${formatCurrency(banco.ingresos + cartera.ingresos)}** | **${formatCurrency(banco.egresos + cartera.egresos)}** | ${formatCurrency(0)} | **${formatCurrency(banco.saldoActual + cartera.saldoActual)}** |`,
      ``,
      `## 2. Gastos por Categoría`,
      `| Categoría | Movimientos | Total | % del Gasto |`,
      `| :--- | :---: | ---: | ---: |`,
      ...categorias.map(
        (c) =>
          `| ${escapeMdCell(c.categoria)} | ${c.cantidad} | ${formatCurrency(c.total)} | ${c.porcentaje.toFixed(1)}% |`
      ),
      ``,
      `## 3. Detalle de Movimientos`,
      `| Fecha | Hora | Tipo | Cuenta | Categoría | Concepto | Monto |`,
      `| :--- | :---: | :--- | :--- | :--- | :--- | ---: |`,
      ...ordenados.map((tx) => {
        const dest = tx.cuentaDestino ?? (tx.cuenta === 'banco' ? 'cartera' : 'banco');
        const cuentaLabel =
          tx.tipo === 'transferencia'
            ? `${accountLabel(tx.cuenta)} -> ${accountLabel(dest)}`
            : accountLabel(tx.cuenta);
        const signo = tx.tipo === 'egreso' ? '-' : tx.tipo === 'ingreso' ? '+' : '';
        return `| ${tx.fecha} | ${tx.hora ?? '--:--'} | ${tx.tipo.toUpperCase()} | ${cuentaLabel} | ${escapeMdCell(tx.categoria)} | ${escapeMdCell(tx.concepto)} | ${signo}${formatCurrency(tx.monto)} |`;
      }),
      ``,
      `---`,
      `<!-- DATA_BACKUP_JSON_START`,
      JSON.stringify(transactions),
      `DATA_BACKUP_JSON_END -->`,
    ];

    downloadBlob(lines.join('\n'), `estado-cuenta-historico-${fecha}.md`, 'text/markdown');
  },

  exportTXT(transactions: Transaction[]): void {
    const { fecha } = getCurrentLocalDateTime();
    const banco = calculateAccountSummary(transactions, 'banco');
    const cartera = calculateAccountSummary(transactions, 'cartera');

    const ordered = [...transactions]
      .map((tx, idx) => ({ tx, idx }))
      .sort((a, b) => {
        const cmp = `${a.tx.fecha} ${a.tx.hora ?? '00:00'}`.localeCompare(
          `${b.tx.fecha} ${b.tx.hora ?? '00:00'}`
        );
        return cmp !== 0 ? cmp : a.idx - b.idx;
      })
      .map(({ tx }) => tx);

    const lines: string[] = [
      `====================================================================`,
      `ESTADO DE CUENTA PERSONAL - HISTÓRICO COMPLETO (${fecha})`,
      `====================================================================`,
      `Saldo Cuenta Bancaria : ${formatCurrency(banco.saldoActual)}`,
      `Saldo Cartera         : ${formatCurrency(cartera.saldoActual)}`,
      `Liquidez Consolidada  : ${formatCurrency(banco.saldoActual + cartera.saldoActual)}`,
      `--------------------------------------------------------------------`,
      ...ordered.map((tx) => {
        const dest = tx.cuentaDestino ?? (tx.cuenta === 'banco' ? 'cartera' : 'banco');
        const cuentaTxt =
          tx.tipo === 'transferencia'
            ? `${accountLabel(tx.cuenta)} -> ${accountLabel(dest)}`
            : accountLabel(tx.cuenta);
        const signo = tx.tipo === 'egreso' ? '-' : tx.tipo === 'ingreso' ? '+' : '';
        return `[${tx.fecha} ${tx.hora ?? '--:--'}] ${tx.tipo.toUpperCase().padEnd(13)} | ${cuentaTxt.padEnd(26)} | ${tx.categoria.padEnd(28)} | ${tx.concepto} : ${signo}${formatCurrency(tx.monto)}`;
      }),
      `--------------------------------------------------------------------`,
      `###JSON_PAYLOAD###`,
      JSON.stringify(transactions),
    ];

    downloadBlob(lines.join('\n'), `estado-cuenta-historico-${fecha}.txt`, 'text/plain');
  },

  parseImportedFile(rawContent: string): ImportResult {
    const trimmed = rawContent.trim();
    let rawList: unknown;

    // 1. JSON directo (array o envoltura con propiedad movimientos)
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'movimientos' in parsed &&
        Array.isArray((parsed as { movimientos: unknown }).movimientos)
      ) {
        rawList = (parsed as { movimientos: unknown[] }).movimientos;
      }
    } else {
      // 2. Markdown con bloque oculto DATA_BACKUP_JSON_START
      const mdMatch = trimmed.match(/DATA_BACKUP_JSON_START\s*([\s\S]*?)\s*DATA_BACKUP_JSON_END/);
      if (mdMatch?.[1]) {
        rawList = JSON.parse(mdMatch[1]);
      } else {
        // 3. TXT con marcador ###JSON_PAYLOAD###
        const txtMarker = '###JSON_PAYLOAD###';
        const txtIdx = trimmed.indexOf(txtMarker);
        if (txtIdx !== -1) {
          const jsonPart = trimmed.slice(txtIdx + txtMarker.length).trim();
          rawList = JSON.parse(jsonPart);
        }
      }
    }

    if (!Array.isArray(rawList)) {
      throw new Error(
        'Formato de archivo no reconocido. Usa un .json, .md o .txt exportado por esta aplicación.'
      );
    }

    const sanitized: Transaction[] = [];
    let skipped = 0;

    for (const item of rawList) {
      const tx = sanitizeTransaction(item);
      if (tx) sanitized.push(tx);
      else skipped += 1;
    }

    if (rawList.length > 0 && sanitized.length === 0) {
      throw new Error('El archivo no contiene movimientos válidos.');
    }

    return { transactions: sanitized, skipped };
  },
};