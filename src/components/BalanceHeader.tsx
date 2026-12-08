import { Landmark, Scale, Wallet } from 'lucide-react';
import { AccountSummary } from '../types/finance';

interface BalanceHeaderProps {
  bank: AccountSummary;
  wallet: AccountSummary;
}

const fmt = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

export function BalanceHeader({ bank, wallet }: BalanceHeaderProps) {
  const totalBalance = bank.saldoActual + wallet.saldoActual;
  const totalExpenses = bank.egresos + wallet.egresos;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm border-l-4 border-l-blue-600">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Cuenta Bancaria
          </span>
          <Landmark className="h-5 w-5 text-blue-600" />
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900">{fmt(bank.saldoActual)}</p>
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>Ingresos: {fmt(bank.ingresos)}</span>
          <span>Gastos: {fmt(bank.egresos)}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm border-l-4 border-l-emerald-600">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Cartera (Efectivo)
          </span>
          <Wallet className="h-5 w-5 text-emerald-600" />
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900">{fmt(wallet.saldoActual)}</p>
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>Ingresos: {fmt(wallet.ingresos)}</span>
          <span>Gastos: {fmt(wallet.egresos)}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Liquidez Consolidada
          </span>
          <Scale className="h-5 w-5 text-sky-400" />
        </div>
        <p className="mt-2 text-2xl font-bold">{fmt(totalBalance)}</p>
        <div className="mt-2 flex justify-between text-xs text-slate-400">
          <span>Gasto operativo total: {fmt(totalExpenses)}</span>
        </div>
      </div>
    </div>
  );
}