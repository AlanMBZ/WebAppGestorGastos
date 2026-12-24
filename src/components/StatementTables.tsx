import { useState } from 'react';
import { Filter, Lock, Pencil, Settings, Trash2 } from 'lucide-react';
import { getCategoryBadgeClass } from '../core/categories';
import { formatDisplayDate, formatMXN } from '../core/financeEngine';
import type {
  CategoryBreakdown,
  CreditCardConfig,
  CreditCardSummary,
  StatementLedgerRow,
  Transaction,
} from '../types/finance';

interface StatementTablesProps {
  bankLedger: StatementLedgerRow[];
  walletLedger: StatementLedgerRow[];
  creditLedger: StatementLedgerRow[];
  creditCardConfig: CreditCardConfig;
  creditSummary: CreditCardSummary;
  categoryBreakdown: CategoryBreakdown[];
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onOpenCreditConfig: () => void;
}

const fmt = (n: number) => formatMXN(n);

const toCleanTransaction = (row: StatementLedgerRow): Transaction => ({
  id: row.id,
  fecha: row.fecha,
  ...(row.hora ? { hora: row.hora } : {}),
  concepto: row.concepto,
  monto: row.monto,
  tipo: row.tipo,
  cuenta: row.cuenta,
  ...(row.cuentaDestino ? { cuentaDestino: row.cuentaDestino } : {}),
  categoria: row.categoria,
});

export function StatementTables({
  bankLedger,
  walletLedger,
  creditLedger,
  creditCardConfig,
  creditSummary,
  categoryBreakdown,
  onEdit,
  onDelete,
  onOpenCreditConfig,
}: StatementTablesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');

  const allCategories = Array.from(
    new Set<string>(
      [...bankLedger, ...walletLedger, ...creditLedger].map((item) => item.categoria)
    )
  ).sort();

  const effectiveCategory =
    selectedCategory === 'TODAS' || allCategories.includes(selectedCategory)
      ? selectedCategory
      : 'TODAS';

  const filterRows = (rows: StatementLedgerRow[]) => {
    const filtered =
      effectiveCategory === 'TODAS'
        ? rows
        : rows.filter((r) => r.categoria === effectiveCategory);
    return [...filtered].reverse();
  };

  const renderLedgerTable = ({
    title,
    subtitle,
    balanceLabel,
    balanceValue,
    headerBgColor,
    headerClassName,
    rows,
    amountColumnLabel,
    balanceColumnLabel,
    extraHeaderAction,
  }: {
    title: string;
    subtitle?: string;
    balanceLabel: string;
    balanceValue: number;
    headerBgColor?: string;
    headerClassName?: string;
    rows: StatementLedgerRow[];
    amountColumnLabel: string;
    balanceColumnLabel: string;
    extraHeaderAction?: React.ReactNode;
  }) => {
    const visibleRows = filterRows(rows);

    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white ${headerClassName ?? ''}`}
          style={headerBgColor ? { backgroundColor: headerBgColor } : undefined}
        >
          <div>
            <h3 className="text-sm font-bold sm:text-base">{title}</h3>
            <p className="text-xs text-white/85">
              {visibleRows.length}{' '}
              {visibleRows.length === 1 ? 'movimiento mostrado' : 'movimientos mostrados'}
              {subtitle ? ` · ${subtitle}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {extraHeaderAction}
            <div className="text-right">
              <span className="block text-[10px] font-semibold tracking-wider text-white/80 uppercase">
                {balanceLabel}
              </span>
              <span className="text-lg font-bold tracking-tight">{fmt(balanceValue)}</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-150 border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="px-4 py-2.5">Fecha</th>
                <th className="px-4 py-2.5">Concepto</th>
                <th className="px-4 py-2.5">Categoría</th>
                <th className="px-4 py-2.5 text-right">{amountColumnLabel}</th>
                <th className="px-4 py-2.5 text-right">{balanceColumnLabel}</th>
                <th className="px-4 py-2.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-slate-400"
                  >
                    No hay movimientos registrados en esta vista.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const isPositive = row.efecto >= 0;
                  return (
                    <tr key={row.id} className="transition hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                        {formatDisplayDate(row.fecha)}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-slate-800">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{row.concepto}</span>
                          {row.esAutomatico && (
                            <span className="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-700 ring-1 ring-cyan-200">
                              Auto
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${getCategoryBadgeClass(
                            row.categoria
                          )}`}
                        >
                          {row.categoria}
                        </span>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold ${
                          isPositive ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {fmt(row.efecto)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-bold text-slate-900">
                        {fmt(row.saldoAcumulado)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {row.esAutomatico ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400"
                            title="Calculado automáticamente según tu configuración de corte"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Auto
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(toCleanTransaction(row))}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                              title="Editar movimiento"
                              aria-label="Editar movimiento"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(row.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Eliminar movimiento"
                              aria-label="Eliminar movimiento"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  const bankBalance = bankLedger.length > 0 ? bankLedger[bankLedger.length - 1].saldoAcumulado : 0;
  const walletBalance =
    walletLedger.length > 0 ? walletLedger[walletLedger.length - 1].saldoAcumulado : 0;

  return (
    <div className="space-y-6">
      {/* Barra de filtro */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Filter className="h-4 w-4 text-slate-400" />
          <span>Filtrar tablas por categoría:</span>
        </div>
        <select
          value={effectiveCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-400 sm:text-sm"
        >
          <option value="TODAS">Todas las categorías (Ingresos y Egresos)</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Banco y Cartera */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {renderLedgerTable({
          title: 'Estado de Cuenta: Cuenta Bancaria',
          balanceLabel: 'Saldo en cuenta',
          balanceValue: bankBalance,
          headerClassName: 'bg-blue-600',
          rows: bankLedger,
          amountColumnLabel: 'Monto',
          balanceColumnLabel: 'Saldo',
        })}

        {renderLedgerTable({
          title: 'Estado de Cuenta: Cartera (Efectivo)',
          balanceLabel: 'Saldo en cuenta',
          balanceValue: walletBalance,
          headerClassName: 'bg-emerald-600',
          rows: walletLedger,
          amountColumnLabel: 'Monto',
          balanceColumnLabel: 'Saldo',
        })}
      </div>

      {/* Tarjeta de Crédito (ancho completo) */}
      {renderLedgerTable({
        title: `Estado de Cuenta: ${creditCardConfig.nombre}`,
        subtitle: `Límite ${fmt(creditSummary.limiteCredito)} · Próximo corte ${formatDisplayDate(creditSummary.fechaProximoCorte)}`,
        balanceLabel: 'Disponible actual',
        balanceValue: creditSummary.saldoDisponible,
        headerBgColor: creditCardConfig.colorHex,
        rows: creditLedger,
        amountColumnLabel: 'Cargo / Pago',
        balanceColumnLabel: 'Disponible',
        extraHeaderAction: (
          <button
            type="button"
            onClick={onOpenCreditConfig}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            title="Configurar tarjeta"
          >
            <Settings className="h-3.5 w-3.5" />
            Configurar
          </button>
        ),
      })}

      {/* Resumen de categorías si existen egresos */}
      {categoryBreakdown.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Distribución de egresos por categoría (incluye tarjeta)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryBreakdown.map((item) => (
              <div
                key={item.categoria}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700">{item.categoria}</span>
                  <span className="font-bold text-slate-900">{fmt(item.total)}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-slate-800"
                    style={{ width: `${Math.min(100, item.porcentaje)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {item.porcentaje.toFixed(1)}% · {item.cantidad}{' '}
                  {item.cantidad === 1 ? 'registro' : 'registros'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}