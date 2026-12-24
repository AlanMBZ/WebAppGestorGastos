import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatDisplayDate,
  formatMXN,
  getCurrentLocalDateTime,
} from '../core/financeEngine';
import type { ExportContext } from './dataExchangeService';

type JsPDFWithAutoTable = jsPDF & { lastAutoTable?: { finalY: number } };

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [8, 145, 178];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function generateStatementPDF(ctx: ExportContext): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPDFWithAutoTable;
  const { fecha, hora } = getCurrentLocalDateTime();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const cardRgb = hexToRgb(ctx.creditCardConfig.colorHex);

  // Encabezado
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Control Financiero y Estado de Cuenta', margin, 11.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generado el ${formatDisplayDate(fecha)} a las ${hora}  ·  ${ctx.transactions.length} registros`,
    margin,
    18.5
  );

  // Cuadrícula 2x2 de tarjetas
  const gap = 4;
  const cardW = (contentWidth - gap) / 2;
  const cardH = 21;
  let y = 32;

  const drawLightCard = (
    x: number,
    topY: number,
    accent: [number, number, number],
    title: string,
    amount: string,
    detail: string
  ) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, topY, cardW, cardH, 2.5, 2.5, 'FD');
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.rect(x, topY, 2.2, cardH, 'F');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(title.toUpperCase(), x + 5, topY + 6);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12.5);
    doc.text(amount, x + 5, topY + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(detail, x + 5, topY + 18);
  };

  drawLightCard(
    margin,
    y,
    [37, 99, 235],
    'Cuenta Bancaria',
    formatMXN(ctx.bankSummary.saldoActual),
    `Ing: ${formatMXN(ctx.bankSummary.ingresos)}  ·  Gas: ${formatMXN(ctx.bankSummary.gastos)}`
  );

  drawLightCard(
    margin + cardW + gap,
    y,
    [16, 185, 129],
    'Cartera (Efectivo)',
    formatMXN(ctx.walletSummary.saldoActual),
    `Ing: ${formatMXN(ctx.walletSummary.ingresos)}  ·  Gas: ${formatMXN(ctx.walletSummary.gastos)}`
  );

  y += cardH + gap;

  drawLightCard(
    margin,
    y,
    cardRgb,
    `Tarjeta: ${ctx.creditCardConfig.nombre}`,
    `${formatMXN(ctx.creditSummary.saldoDisponible)} disp.`,
    `Lím: ${formatMXN(ctx.creditSummary.limiteCredito)}  ·  Usado: ${formatMXN(
      ctx.creditSummary.saldoUtilizadoCiclo
    )}  ·  Corte: ${formatDisplayDate(ctx.creditSummary.fechaProximoCorte)}`
  );

  // Liquidez Consolidada (oscura)
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin + cardW + gap, y, cardW, cardH, 2.5, 2.5, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('LIQUIDEZ NETA CONSOLIDADA', margin + cardW + gap + 5, y + 6);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12.5);
  doc.text(formatMXN(ctx.consolidatedLiquidity), margin + cardW + gap + 5, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Gasto operativo total: ${formatMXN(ctx.totalOperationalExpenses)}`,
    margin + cardW + gap + 5,
    y + 18
  );

  y += cardH + 9;

  const ensureSpace = (minSpace: number) => {
    if (y > doc.internal.pageSize.getHeight() - minSpace) {
      doc.addPage();
      y = 18;
    }
  };

  // Tabla 1: Categorías
  if (ctx.categoryBreakdown.length > 0) {
    ensureSpace(35);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Clasificación de Egresos por Categoría', margin, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      head: [['Categoría', 'Movimientos', 'Participación', 'Total']],
      body: ctx.categoryBreakdown.map((item) => [
        item.categoria,
        String(item.cantidad),
        `${item.porcentaje.toFixed(1)}%`,
        formatMXN(item.total),
      ]),
      styles: { fontSize: 8, cellPadding: 2.2 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: margin, right: margin },
    });

    y = (doc.lastAutoTable?.finalY ?? y) + 9;
  }

  const renderLedgerSection = (
    title: string,
    rows: ExportContext['bankLedger'],
    headerColor: [number, number, number],
    amountCol: string,
    balanceCol: string,
    finalBalanceLabel: string,
    finalBalanceValue: number
  ) => {
    ensureSpace(36);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`${title}  —  ${finalBalanceLabel}: ${formatMXN(finalBalanceValue)}`, margin, y);
    y += 3;

    const body =
      rows.length === 0
        ? [['-', 'Sin movimientos registrados', '-', '-', '-']]
        : rows.map((r) => [
            formatDisplayDate(r.fecha),
            `${r.concepto}${r.esAutomatico ? ' [Auto]' : ''}`,
            r.categoria,
            `${r.efecto >= 0 ? '+' : ''}${formatMXN(r.efecto)}`,
            formatMXN(r.saldoAcumulado),
          ]);

    autoTable(doc, {
      startY: y,
      head: [['Fecha', 'Concepto', 'Categoría', amountCol, balanceCol]],
      body,
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: headerColor, textColor: 255 },
      columnStyles: {
        0: { cellWidth: 21 },
        3: { halign: 'right', cellWidth: 26 },
        4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      },
      margin: { left: margin, right: margin },
    });

    y = (doc.lastAutoTable?.finalY ?? y) + 9;
  };

  renderLedgerSection(
    'Estado de Cuenta: Cuenta Bancaria',
    ctx.bankLedger,
    [37, 99, 235],
    'Monto',
    'Saldo',
    'Saldo',
    ctx.bankSummary.saldoActual
  );

  renderLedgerSection(
    'Estado de Cuenta: Cartera (Efectivo)',
    ctx.walletLedger,
    [16, 185, 129],
    'Monto',
    'Saldo',
    'Saldo',
    ctx.walletSummary.saldoActual
  );

  renderLedgerSection(
    `Estado de Cuenta: ${ctx.creditCardConfig.nombre}`,
    ctx.creditLedger,
    cardRgb,
    'Cargo / Pago',
    'Disponible',
    'Disponible',
    ctx.creditSummary.saldoDisponible
  );

  doc.save(`estado-cuenta-${fecha}.pdf`);
}