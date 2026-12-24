import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CATEGORY_STYLES } from '../core/categories';
import {
  buildAccountLedger,
  calculateAccountSummary,
  getCurrentLocalDateTime,
  groupExpensesByCategory,
} from '../core/financeEngine';
import { Transaction } from '../types/finance';

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

export const pdfReportService = {
  generateStatementPDF(transactions: Transaction[]): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageHeight = doc.internal.pageSize.getHeight();
    const { fecha, hora } = getCurrentLocalDateTime();

    const banco = calculateAccountSummary(transactions, 'banco');
    const cartera = calculateAccountSummary(transactions, 'cartera');
    const totalLiquidez = banco.saldoActual + cartera.saldoActual;
    const categorias = groupExpensesByCategory(transactions);

    // Encabezado oscuro tipo estado de cuenta
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('ESTADO DE CUENTA PERSONAL', 14, 14);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(203, 213, 225);
    doc.text(
      `Corte histórico generado: ${fecha} ${hora} hrs  |  Movimientos: ${transactions.length}`,
      14,
      22
    );

    // Tarjetas resumen de liquidez
    const drawCard = (
      x: number,
      title: string,
      amount: number,
      sub: string,
      accent: [number, number, number]
    ) => {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, 38, 58, 22, 2, 2, 'FD');
      doc.setFillColor(...accent);
      doc.rect(x, 38, 2.5, 22, 'F');

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.text(title, x + 6, 44.5);

      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(fmtMoney(amount), x + 6, 51.5);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(sub, x + 6, 56.5);
    };

    drawCard(
      14,
      'CUENTA BANCARIA',
      banco.saldoActual,
      `Ingresos: ${fmtMoney(banco.ingresos)}`,
      [37, 99, 235]
    );
    drawCard(
      76,
      'CARTERA (EFECTIVO)',
      cartera.saldoActual,
      `Gastos: ${fmtMoney(cartera.egresos)}`,
      [16, 185, 129]
    );
    drawCard(
      138,
      'LIQUIDEZ TOTAL',
      totalLiquidez,
      `Gasto total: ${fmtMoney(banco.egresos + cartera.egresos)}`,
      [15, 23, 42]
    );

    // Tabla 1: Clasificación de gastos por categoría
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('1. Clasificación de Egresos por Categoría', 14, 70);

    autoTable(doc, {
      startY: 73,
      head: [['Categoría', 'Movimientos', 'Total Gastado', '% del Total']],
      body:
        categorias.length > 0
          ? categorias.map((c) => [
              c.categoria,
              String(c.cantidad),
              fmtMoney(c.total),
              `${c.porcentaje.toFixed(1)}%`,
            ])
          : [['Sin egresos registrados', '0', fmtMoney(0), '0.0%']],
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'right', fontStyle: 'bold' },
        3: { halign: 'right' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const style = CATEGORY_STYLES[String(data.cell.raw)];
          if (style) {
            data.cell.styles.textColor = style.hex;
          }
        }
      },
      margin: { left: 14, right: 14 },
    });

    // Helper para tablas de estado de cuenta por fuente
    const renderLedgerSection = (
      title: string,
      account: 'banco' | 'cartera',
      headerColor: [number, number, number]
    ) => {
      const ledger = buildAccountLedger(transactions, account);
      const prevFinalY =
        (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 73;
      let startHeadingY = prevFinalY + 10;

      // Evita que el título quede huérfano al final de la página
      if (startHeadingY + 26 > pageHeight - 14) {
        doc.addPage();
        startHeadingY = 18;
      }

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(title, 14, startHeadingY);

      autoTable(doc, {
        startY: startHeadingY + 3,
        head: [['Fecha', 'Concepto', 'Categoría', 'Movimiento', 'Saldo']],
        body:
          ledger.length > 0
            ? ledger.map((row) => [
                row.fecha,
                row.concepto,
                row.categoria,
                `${row.efectoEnCuenta >= 0 ? '+' : ''}${fmtMoney(row.efectoEnCuenta)}`,
                fmtMoney(row.saldoAcumulado),
              ])
            : [['—', 'Sin movimientos en esta cuenta', '—', '—', fmtMoney(0)]],
        theme: 'grid',
        headStyles: { fillColor: headerColor, fontSize: 8.5 },
        bodyStyles: { fontSize: 7.8 },
        columnStyles: {
          0: { cellWidth: 22 },
          3: { halign: 'right', fontStyle: 'bold' },
          4: { halign: 'right' },
        },
        didParseCell: (data) => {
          if (data.section !== 'body') return;
          if (data.column.index === 2) {
            const style = CATEGORY_STYLES[String(data.cell.raw)];
            if (style) {
              data.cell.styles.textColor = style.hex;
            }
          }
          if (data.column.index === 3) {
            const val = String(data.cell.raw);
            if (val !== '—') {
              data.cell.styles.textColor = val.startsWith('+')
                ? [22, 163, 74]
                : [220, 38, 38];
            }
          }
        },
        margin: { left: 14, right: 14 },
      });
    };

    renderLedgerSection('2. Estado de Cuenta: Cuenta Bancaria', 'banco', [37, 99, 235]);
    renderLedgerSection('3. Estado de Cuenta: Cartera (Efectivo)', 'cartera', [5, 150, 105]);

    doc.save(`estado-cuenta-personal-${fecha}.pdf`);
  },
};