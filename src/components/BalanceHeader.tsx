import {
  AlertTriangle,
  CreditCard,
  Landmark,
  Scale,
  Settings,
  Wallet,
} from 'lucide-react';
import { formatDisplayDate, formatMXN } from '../core/financeEngine';
import type {
  AccountSummary,
  CreditCardConfig,
  CreditCardSummary,
} from '../types/finance';

interface BalanceHeaderProps {
  bankSummary: AccountSummary;
  walletSummary: AccountSummary;
  creditCardConfig: CreditCardConfig;
  creditSummary: CreditCardSummary;
  consolidatedLiquidity: number;
  totalOperationalExpenses: number;
  onOpenCreditConfig: () => void;
}

export function BalanceHeader({
  bankSummary,
  walletSummary,
  creditCardConfig,
  creditSummary,
  consolidatedLiquidity,
  totalOperationalExpenses,
  onOpenCreditConfig,
}: BalanceHeaderProps) {
  const usagePct =
    creditSummary.limiteCredito > 0
      ? Math.min(
          100,
          Math.max(0, (creditSummary.saldoUtilizadoCiclo / creditSummary.limiteCredito) * 100)
        )
      : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Cuenta Bancaria */}
        <article className="rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Cuenta Bancaria
            </span>
            <Landmark className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {formatMXN(bankSummary.saldoActual)}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Ingresos: {formatMXN(bankSummary.ingresos)}</span>
            <span>Gastos: {formatMXN(bankSummary.gastos)}</span>
          </div>
          {creditSummary.apartadoBancoTotal > 0 && (
            <p className="mt-1 text-[11px] font-medium text-cyan-700">
              Apartado automático TDC: -{formatMXN(creditSummary.apartadoBancoTotal)}
            </p>
          )}
        </article>

        {/* Cartera (Efectivo) */}
        <article className="rounded-2xl border border-slate-200 border-l-4 border-l-emerald-500 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Cartera (Efectivo)
            </span>
            <Wallet className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {formatMXN(walletSummary.saldoActual)}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Ingresos: {formatMXN(walletSummary.ingresos)}</span>
            <span>Gastos: {formatMXN(walletSummary.gastos)}</span>
          </div>
        </article>

        {/* Liquidez Consolidada */}
        <article className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
              Liquidez Consolidada
            </span>
            <Scale className="h-5 w-5 text-sky-400" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-white">
            {formatMXN(consolidatedLiquidity)}
          </p>
          <p className="mt-3 text-xs text-slate-300">
            Gasto operativo total: {formatMXN(totalOperationalExpenses)}
          </p>
          {creditSummary.deudaNoApartada > 0 && (
            <p className="mt-1 text-[11px] text-cyan-300">
              Incluye -{formatMXN(creditSummary.deudaNoApartada)} de crédito por cortar
            </p>
          )}
        </article>

        {/* Tarjeta de Crédito */}
        <article
          className="rounded-2xl border border-slate-200 border-l-4 bg-white p-5 shadow-xs"
          style={{ borderLeftColor: creditCardConfig.colorHex }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <CreditCard
                className="h-4 w-4 shrink-0"
                style={{ color: creditCardConfig.colorHex }}
              />
              <span
                className="truncate text-xs font-semibold tracking-wide text-slate-600 uppercase"
                title={creditCardConfig.nombre}
              >
                {creditCardConfig.nombre}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenCreditConfig}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Configurar tarjeta, límite y fecha de corte"
            >
              <Settings className="h-3.5 w-3.5" />
              Ajustar
            </button>
          </div>

          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {formatMXN(creditSummary.saldoDisponible)}
          </p>
          <p className="text-[11px] text-slate-500">Disponible de {formatMXN(creditSummary.limiteCredito)}</p>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${usagePct}%`,
                backgroundColor:
                  usagePct >= 90 ? '#e11d48' : creditCardConfig.colorHex,
              }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Usado: {formatMXN(creditSummary.saldoUtilizadoCiclo)}</span>
            <span>Corte: {formatDisplayDate(creditSummary.fechaProximoCorte)}</span>
          </div>
        </article>
      </div>

      {/* Aviso previo o día de corte */}
      {creditSummary.enVentanaAviso && (
        <div
          className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
            creditCardConfig.descuentoAutomatico
              ? 'border-cyan-200 bg-cyan-50 text-cyan-950'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                creditCardConfig.descuentoAutomatico ? 'text-cyan-700' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="font-semibold">
                {creditSummary.diasParaCorte === 1
                  ? `Mañana es la fecha de corte (${formatDisplayDate(creditSummary.fechaProximoCorte)}): realiza el pago de tu ${creditCardConfig.nombre}.`
                  : creditSummary.diasParaCorte === 0
                    ? `Hoy es la fecha de corte (${formatDisplayDate(creditSummary.fechaProximoCorte)}): confirma el pago de tu ${creditCardConfig.nombre}.`
                    : `Faltan ${creditSummary.diasParaCorte} días para el corte (${formatDisplayDate(creditSummary.fechaProximoCorte)}) de tu ${creditCardConfig.nombre}.`}
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                {creditCardConfig.descuentoAutomatico
                  ? `Saldo del ciclo: ${formatMXN(creditSummary.montoAviso)} (ya descontado/apartado de tu Cuenta Bancaria). Tu crédito disponible se regenera el ${formatDisplayDate(creditSummary.fechaRegeneracion)}.`
                  : `Saldo pendiente por pagar: ${formatMXN(creditSummary.montoAviso)}. El descuento automático está desactivado; registra un traspaso desde Cuenta Bancaria o Cartera.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCreditConfig}
            className="shrink-0 self-start rounded-xl border border-current/20 bg-white/80 px-3 py-1.5 text-xs font-semibold transition hover:bg-white sm:self-center"
          >
            Ver configuración
          </button>
        </div>
      )}
    </div>
  );
}