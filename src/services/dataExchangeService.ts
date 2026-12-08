import {
  calculateAccountSummary,
  getCurrentLocalDateTime,
  groupExpensesByCategory,
} from '../core/financeEngine';
import { Transaction } from '../types/finance';

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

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

    const ordenados = [...transactions].sort((a, b) =>
      `${b.fecha} ${b.hora ?? '00:00'}`.localeCompare(`${a.fecha} ${a.hora ?? '00:00'}`)
    );

    const lines: string[] = [
      `# Estado de Cuenta Personal (Histórico Completo)`,
      `> **Fecha de exportación:** ${fecha} | **Total de movimientos:** ${transactions.length}`,
      ``,
      `## 1. Resumen de Liquidez`,
      `| Cuenta | Ingresos | Egresos | Transferencias Netas | Saldo Actual |`,
      `| :--- | ---: | ---: | ---: | ---: |`,
      `| **Cuenta Bancaria** | ${formatCurrency(banco.ingresos)} | ${formatCurrency(banco.egresos)} | ${formatCurrency(banco.transferenciasRecibidas - banco.transferenciasEnviadas)} | **${formatCurrency(banco.saldoActual)}** |`,
      `| **Cartera (Efectivo)** | ${formatCurrency(cartera.ingresos)} | ${formatCurrency(cartera.egresos)} | ${formatCurrency(cartera.transferenciasRecibidas - cartera.transferenciasEnviadas)} | **${formatCurrency(cartera.saldoActual)}** |`,
      `| **Consolidado Total** | **${formatCurrency(banco.ingresos + cartera.ingresos)}** | **${formatCurrency(banco.egresos + cartera.egresos)}** | $0.00 | **${formatCurrency(banco.saldoActual + cartera.saldoActual)}** |`,
      ``,
      `## 2. Gastos por Categoría`,
      `| Categoría | Movimientos | Total | % del Gasto |`,
      `| :--- | :---: | ---: | ---: |`,
      ...categorias.map(
        (c) => `| ${c.categoria} | ${c.cantidad} | ${formatCurrency(c.total)} | ${c.porcentaje.toFixed(1)}% |`
      ),
      ``,
      `## 3. Detalle de Movimientos`,
      `| Fecha | Hora | Tipo | Cuenta | Categoría | Concepto | Monto |`,
      `| :--- | :---: | :--- | :--- | :--- | :--- | ---: |`,
      ...ordenados.map((tx) => {
        const cuentaLabel =
          tx.tipo === 'transferencia'
            ? `${tx.cuenta} -> ${tx.cuentaDestino}`
            : tx.cuenta === 'banco'
            ? 'Cuenta Bancaria'
            : 'Cartera';
        const signo = tx.tipo === 'egreso' ? '-' : tx.tipo === 'ingreso' ? '+' : '';
        return `| ${tx.fecha} | ${tx.hora ?? '--:--'} | ${tx.tipo.toUpperCase()} | ${cuentaLabel} | ${tx.categoria} | ${tx.concepto} | ${signo}${formatCurrency(tx.monto)} |`;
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

    const lines: string[] = [
      `====================================================================`,
      `ESTADO DE CUENTA PERSONAL - HISTÓRICO COMPLETO (${fecha})`,
      `====================================================================`,
      `Saldo Cuenta Bancaria : ${formatCurrency(banco.saldoActual)}`,
      `Saldo Cartera         : ${formatCurrency(cartera.saldoActual)}`,
      `Liquidez Consolidada  : ${formatCurrency(banco.saldoActual + cartera.saldoActual)}`,
      `--------------------------------------------------------------------`,
      ...transactions.map(
        (tx) =>
          `[${tx.fecha} ${tx.hora ?? '00:00'}] ${tx.tipo.toUpperCase().padEnd(13)} | ${tx.cuenta.padEnd(7)} | ${tx.categoria.padEnd(36)} | ${tx.concepto} : ${formatCurrency(tx.monto)}`
      ),
      `--------------------------------------------------------------------`,
      `###JSON_PAYLOAD###`,
      JSON.stringify(transactions),
    ];

    downloadBlob(lines.join('\n'), `estado-cuenta-historico-${fecha}.txt`, 'text/plain');
  },

  parseImportedFile(rawContent: string): Transaction[] {
    const trimmed = rawContent.trim();

    // 1. Si es JSON directo (array o envoltura con propiedad movimientos)
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : parsed.movimientos;
      if (Array.isArray(list)) return list as Transaction[];
    }

    // 2. Si es Markdown con bloque oculto DATA_BACKUP_JSON_START
    const mdMatch = trimmed.match(/DATA_BACKUP_JSON_START\s*([\s\S]*?)\s*DATA_BACKUP_JSON_END/);
    if (mdMatch?.[1]) {
      return JSON.parse(mdMatch[1]) as Transaction[];
    }

    // 3. Si es TXT con marcador ###JSON_PAYLOAD###
    const txtMarker = '###JSON_PAYLOAD###';
    const txtIdx = trimmed.indexOf(txtMarker);
    if (txtIdx !== -1) {
      const jsonPart = trimmed.slice(txtIdx + txtMarker.length).trim();
      return JSON.parse(jsonPart) as Transaction[];
    }

    throw new Error('Formato de archivo no reconocido. Usa un .json, .md o .txt exportado por esta aplicación.');
  },
};