import { useState } from 'react';
import { Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { CATEGORY_STYLES } from '../core/categories';
import {
  CategoryBreakdown,
  StatementLedgerRow,
  Transaction,
} from '../types/finance';

interface StatementTablesProps {
  bankLedger: StatementLedgerRow[];
  walletLedger: StatementLedgerRow[];
  categoryBreakdown: CategoryBreakdown[];
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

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
  categoryBreakdown,
  onEdit,
  onDelete,
}: StatementTablesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');

  const allCategories = Array.from(
  new Set<string>([...bankLedger, ...walletLedger].map((item) => item.categoria))
  );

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

  const renderLedgerTable = (
    title: string,
    accentClass: string,
    rows: StatementLedgerRow[]
  ) => {
    const visibleRows = filterRows(rows);
    const currentSubtotal = rows.length > 0 ? rows[rows.length - 1].saldoAcumulado : 0;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className={`flex items-center justify-between px-5 py-3.5 text-white ${accentClass}`}>
          <div>
            <h3 className="text-sm font-bold">{title}</h3>
            <p className="text-xs opacity-85">{visibleRows.length} movimientos mostrados</p>
          </div>
          <div className="text-right">
            <span className="block text-[11px] uppercase opacity-80">Saldo en cuenta</span>
            <span className="text-base font-bold">{fmt(currentSubtotal)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Fecha</th>
                <th className="px-4 py-2.5">Concepto</th>
                <th className="px-4 py-2.5">Categoría</th>
                <th className="px-4 py-2.5 text-right">Monto</th>
                <th className="px-4 py-2.5 text-right">Saldo</th>
                <th className="px-4 py-2.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                    No hay movimientos registrados en esta vista.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const badgeStyle =
                    CATEGORY_STYLES[row.categoria]?.badge ?? 'bg-slate-100 text-slate-700';
                  const isPositive = row.efectoEnCuenta >= 0;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                        <div>{row.fecha}</div>
                        {row.hora && <div className="text-[11px] text-slate-400">{row.hora}</div>}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{row.concepto}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
                        >
                          {row.categoria}
                        </span>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-2.5 text-right font-semibold ${
                          isPositive ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {fmt(row.efectoEnCuenta)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs text-slate-600">
                        {fmt(row.saldoAcumulado)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(toCleanTransaction(row))}
                            className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Editar movimiento"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(row.id)}
                            className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Eliminar movimiento"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SlidersHorizontal className="h-4 w-4 text-slate-500" />
          <span>Filtrar tablas por categoría:</span>
        </div>
        <select
          value={effectiveCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
        >
          <option value="TODAS">Todas las categorías (Ingresos y Egresos)</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {renderLedgerTable('Estado de Cuenta: Cuenta Bancaria', 'bg-blue-600', bankLedger)}
        {renderLedgerTable('Estado de Cuenta: Cartera (Efectivo)', 'bg-emerald-600', walletLedger)}
      </div>

      {categoryBreakdown.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Distribución Acumulada de Egresos por Categoría
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryBreakdown.map((item) => (
              <div
                key={item.categoria}
                onClick={() =>
                  setSelectedCategory((prev) =>
                    prev === item.categoria ? 'TODAS' : item.categoria
                  )
                }
                className="cursor-pointer rounded-lg border border-slate-200 p-3 transition hover:border-blue-400 hover:bg-slate-50"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{item.categoria}</span>
                  <span className="font-mono text-slate-500">{item.porcentaje.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-base font-bold text-slate-900">{fmt(item.total)}</span>
                  <span className="text-xs text-slate-500">{item.cantidad} movs.</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${Math.min(item.porcentaje, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}