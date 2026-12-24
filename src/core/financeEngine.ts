import { DEFAULT_CREDIT_CARD_CONFIG } from './categories';
import type {
  AccountSummary,
  AccountType,
  CategoryBreakdown,
  CreditCardConfig,
  CreditCardSummary,
  LiquidAccountType,
  StatementLedgerRow,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finance';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMXN(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(value);
}

export function formatDisplayDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function getCurrentLocalDateTime(): { fecha: string; hora: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return { fecha: `${y}-${m}-${d}`, hora: `${hh}:${mm}` };
}

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + days);
  return formatISODate(dt);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const utc1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / 86_400_000);
}

function daysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function getEffectiveCutoffDate(
  year: number,
  month1Based: number,
  cutoffDay: number
): string {
  const clamped = Math.min(Math.max(1, Math.round(cutoffDay)), daysInMonth(year, month1Based));
  return `${String(year).padStart(4, '0')}-${String(month1Based).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
}

export function getCycleIdForDate(isoDate: string, cutoffDay: number): string {
  const [y, m] = isoDate.split('-').map(Number);
  const eff = getEffectiveCutoffDate(y, m, cutoffDay);
  if (isoDate <= eff) {
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  }
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  return `${String(nextY).padStart(4, '0')}-${String(nextM).padStart(2, '0')}`;
}

export function getCycleCutoffDate(cycleId: string, cutoffDay: number): string {
  const [y, m] = cycleId.split('-').map(Number);
  return getEffectiveCutoffDate(y, m, cutoffDay);
}

export function sanitizeCreditCardConfig(raw: unknown): CreditCardConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CREDIT_CARD_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const nombreRaw = typeof obj.nombre === 'string' ? obj.nombre.trim() : '';
  const limiteRaw = Number(obj.limiteCredito);
  const corteRaw = Number(obj.diaCorte);
  const antRaw = Number(obj.diasAnticipacion);
  const colorRaw = typeof obj.colorHex === 'string' ? obj.colorHex.trim() : '';

  return {
    nombre: nombreRaw.length > 0 ? nombreRaw.slice(0, 40) : DEFAULT_CREDIT_CARD_CONFIG.nombre,
    limiteCredito:
      Number.isFinite(limiteRaw) && limiteRaw > 0
        ? roundCurrency(limiteRaw)
        : DEFAULT_CREDIT_CARD_CONFIG.limiteCredito,
    diaCorte:
      Number.isFinite(corteRaw)
        ? Math.min(31, Math.max(1, Math.round(corteRaw)))
        : DEFAULT_CREDIT_CARD_CONFIG.diaCorte,
    diasAnticipacion:
      Number.isFinite(antRaw)
        ? Math.min(15, Math.max(0, Math.round(antRaw)))
        : DEFAULT_CREDIT_CARD_CONFIG.diasAnticipacion,
    colorHex: /^#[0-9a-fA-F]{6}$/.test(colorRaw)
      ? colorRaw
      : DEFAULT_CREDIT_CARD_CONFIG.colorHex,
    descuentoAutomatico:
      typeof obj.descuentoAutomatico === 'boolean'
        ? obj.descuentoAutomatico
        : DEFAULT_CREDIT_CARD_CONFIG.descuentoAutomatico,
  };
}

export function sanitizeTransaction(raw: unknown): Transaction | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const tipoRaw = obj.tipo;
  if (tipoRaw !== 'egreso' && tipoRaw !== 'ingreso' && tipoRaw !== 'transferencia') {
    return null;
  }
  const tipo: TransactionType = tipoRaw;

  const montoNum = Number(obj.monto);
  if (!Number.isFinite(montoNum) || montoNum <= 0) return null;

  const concepto = typeof obj.concepto === 'string' ? obj.concepto.trim() : '';
  if (!concepto) return null;

  const fechaRaw = typeof obj.fecha === 'string' ? obj.fecha.trim() : '';
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaRaw)
    ? fechaRaw
    : getCurrentLocalDateTime().fecha;

  const horaRaw = typeof obj.hora === 'string' ? obj.hora.trim() : '';
  const hora = /^\d{2}:\d{2}/.test(horaRaw) ? horaRaw.slice(0, 5) : undefined;

  const cuentaRaw = obj.cuenta;
  let cuenta: AccountType =
    cuentaRaw === 'banco' || cuentaRaw === 'cartera' || cuentaRaw === 'credito'
      ? cuentaRaw
      : 'banco';

  // Reglas de integridad para crédito
  if (tipo === 'ingreso' && cuenta === 'credito') {
    cuenta = 'banco';
  }
  if (tipo === 'transferencia' && cuenta === 'credito') {
    return null;
  }

  let cuentaDestino: AccountType | undefined;
  if (tipo === 'transferencia') {
    const destRaw = obj.cuentaDestino;
    if (destRaw === 'banco' || destRaw === 'cartera' || destRaw === 'credito') {
      cuentaDestino = destRaw;
    } else {
      cuentaDestino = cuenta === 'banco' ? 'cartera' : 'banco';
    }
    if (cuentaDestino === cuenta) return null;
  }

  const defaultCat: TransactionCategory =
    tipo === 'transferencia'
      ? cuentaDestino === 'credito'
        ? 'Pago de tarjeta de crédito'
        : 'Transferencia interna'
      : tipo === 'ingreso'
        ? 'Otros ingresos'
        : 'Otros gastos';

  const catRaw = typeof obj.categoria === 'string' ? obj.categoria.trim() : '';
  const categoria = (catRaw || defaultCat) as TransactionCategory;

  const idRaw = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
  const id =
    idRaw ||
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  return {
    id,
    fecha,
    ...(hora ? { hora } : {}),
    concepto,
    monto: roundCurrency(montoNum),
    tipo,
    cuenta,
    ...(tipo === 'transferencia' && cuentaDestino ? { cuentaDestino } : {}),
    categoria,
  };
}

function compareChronological(a: Transaction, b: Transaction): number {
  if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
  const ha = a.hora ?? '00:00';
  const hb = b.hora ?? '00:00';
  if (ha !== hb) return ha.localeCompare(hb);
  return a.id.localeCompare(b.id);
}

export interface AutoLedgerEntry extends Transaction {
  esAutomatico: true;
  cicloCorte: string;
}

export interface CreditCycleComputation {
  autoBankDeductions: AutoLedgerEntry[];
  autoCardRegenerations: AutoLedgerEntry[];
  summary: CreditCardSummary;
}

export function computeCreditCycleData(
  transactions: Transaction[],
  rawConfig: CreditCardConfig,
  todayISO: string = getCurrentLocalDateTime().fecha
): CreditCycleComputation {
  const config = sanitizeCreditCardConfig(rawConfig);
  const currentCycleId = getCycleIdForDate(todayISO, config.diaCorte);
  const nextCutoffDate = getCycleCutoffDate(currentCycleId, config.diaCorte);
  const nextTriggerDate = addDaysISO(nextCutoffDate, -config.diasAnticipacion);
  const nextRegenDate = addDaysISO(nextCutoffDate, 1);

  const chargesByCycle = new Map<string, number>();
  const manualPayments: Array<{ fecha: string; monto: number }> = [];

  for (const tx of transactions) {
    if (tx.tipo === 'egreso' && tx.cuenta === 'credito') {
      const cid = getCycleIdForDate(tx.fecha, config.diaCorte);
      chargesByCycle.set(cid, roundCurrency((chargesByCycle.get(cid) ?? 0) + tx.monto));
    } else if (tx.tipo === 'transferencia' && tx.cuentaDestino === 'credito') {
      manualPayments.push({ fecha: tx.fecha, monto: tx.monto });
    }
  }

  const allCycleIds = Array.from(new Set<string>([...chargesByCycle.keys(), currentCycleId])).sort();
  const remainingByCycle = new Map<string, number>();
  for (const cid of allCycleIds) {
    remainingByCycle.set(cid, chargesByCycle.get(cid) ?? 0);
  }

  // Aplicación FIFO de pagos manuales (salda primero los ciclos más antiguos vencidos o el actual)
  manualPayments.sort((a, b) => a.fecha.localeCompare(b.fecha));
  let saldoAFavor = 0;

  for (const payment of manualPayments) {
    let left = roundCurrency(payment.monto);
    const payCycleId = getCycleIdForDate(payment.fecha, config.diaCorte);
    for (const cid of allCycleIds) {
      if (left <= 0) break;
      if (cid > payCycleId) continue;
      const owed = remainingByCycle.get(cid) ?? 0;
      if (owed <= 0) continue;
      const applied = Math.min(left, owed);
      remainingByCycle.set(cid, roundCurrency(owed - applied));
      left = roundCurrency(left - applied);
    }
    if (left > 0) {
      saldoAFavor = roundCurrency(saldoAFavor + left);
    }
  }

  const autoBankDeductions: AutoLedgerEntry[] = [];
  const autoCardRegenerations: AutoLedgerEntry[] = [];

  let unpaidDebtOnCard = 0;
  let debtNotYetReserved = 0;
  let apartadoBancoTotal = 0;
  let apartadoBancoCicloActual = 0;

  for (const cid of allCycleIds) {
    const owed = remainingByCycle.get(cid) ?? 0;
    if (owed <= 0) continue;

    const cutoff = getCycleCutoffDate(cid, config.diaCorte);
    const trigger = addDaysISO(cutoff, -config.diasAnticipacion);
    const regen = addDaysISO(cutoff, 1);

    const bankDeducted = config.descuentoAutomatico && todayISO >= trigger;
    const cardRegenerated = config.descuentoAutomatico && todayISO > cutoff;

    if (bankDeducted) {
      apartadoBancoTotal = roundCurrency(apartadoBancoTotal + owed);
      if (cid === currentCycleId) {
        apartadoBancoCicloActual = owed;
      }
      autoBankDeductions.push({
        id: `auto-pago-credito-${cid}`,
        fecha: trigger,
        hora: '23:55',
        concepto: `Apartado pago ${config.nombre} (Corte ${formatDisplayDate(cutoff)})`,
        monto: owed,
        tipo: 'transferencia',
        cuenta: 'banco',
        cuentaDestino: 'credito',
        categoria: 'Pago de tarjeta de crédito',
        esAutomatico: true,
        cicloCorte: cid,
      });
    } else {
      debtNotYetReserved = roundCurrency(debtNotYetReserved + owed);
    }

    if (cardRegenerated) {
      autoCardRegenerations.push({
        id: `auto-regen-credito-${cid}`,
        fecha: regen,
        hora: '00:05',
        concepto: `Saldo regenerado (Corte ${formatDisplayDate(cutoff)})`,
        monto: owed,
        tipo: 'transferencia',
        cuenta: 'banco',
        cuentaDestino: 'credito',
        categoria: 'Pago de tarjeta de crédito',
        esAutomatico: true,
        cicloCorte: cid,
      });
    } else {
      unpaidDebtOnCard = roundCurrency(unpaidDebtOnCard + owed);
    }
  }

  const saldoDisponible = roundCurrency(config.limiteCredito - unpaidDebtOnCard + saldoAFavor);
  const deudaNoApartada = Math.max(0, roundCurrency(debtNotYetReserved - saldoAFavor));
  const deudaCicloActual = remainingByCycle.get(currentCycleId) ?? 0;
  const diasParaCorte = diffDaysISO(todayISO, nextCutoffDate);
  const enVentanaAviso = todayISO >= nextTriggerDate && deudaCicloActual > 0;

  return {
    autoBankDeductions,
    autoCardRegenerations,
    summary: {
      limiteCredito: config.limiteCredito,
      saldoUtilizadoCiclo: unpaidDebtOnCard,
      saldoDisponible,
      deudaNoApartada,
      apartadoBancoCicloActual,
      apartadoBancoTotal,
      deudaCicloActual,
      cicloActualId: currentCycleId,
      fechaProximoCorte: nextCutoffDate,
      fechaDescuentoProgramado: nextTriggerDate,
      fechaRegeneracion: nextRegenDate,
      diasParaCorte,
      enVentanaAviso,
      montoAviso: deudaCicloActual,
    },
  };
}

export function buildLiquidAccountLedger(
  transactions: Transaction[],
  account: LiquidAccountType,
  autoBankDeductions: AutoLedgerEntry[] = []
): StatementLedgerRow[] {
  const realEntries: Array<Transaction & { esAutomatico?: boolean; cicloCorte?: string }> =
    transactions.filter(
      (tx) =>
        tx.cuenta === account || (tx.tipo === 'transferencia' && tx.cuentaDestino === account)
    );

  const combined =
    account === 'banco' ? [...realEntries, ...autoBankDeductions] : realEntries;

  combined.sort(compareChronological);

  let runningBalance = 0;
  return combined.map((tx) => {
    let efecto = 0;
    if (tx.tipo === 'ingreso' && tx.cuenta === account) {
      efecto = tx.monto;
    } else if (tx.tipo === 'egreso' && tx.cuenta === account) {
      efecto = -tx.monto;
    } else if (tx.tipo === 'transferencia') {
      if (tx.cuenta === account) efecto = -tx.monto;
      else if (tx.cuentaDestino === account) efecto = tx.monto;
    }

    runningBalance = roundCurrency(runningBalance + efecto);
    return {
      ...tx,
      efecto: roundCurrency(efecto),
      saldoAcumulado: runningBalance,
    };
  });
}

export function buildCreditCardLedger(
  transactions: Transaction[],
  config: CreditCardConfig,
  autoCardRegenerations: AutoLedgerEntry[]
): StatementLedgerRow[] {
  const realEntries: Array<Transaction & { esAutomatico?: boolean; cicloCorte?: string }> =
    transactions.filter(
      (tx) =>
        (tx.tipo === 'egreso' && tx.cuenta === 'credito') ||
        (tx.tipo === 'transferencia' && tx.cuentaDestino === 'credito')
    );

  const combined = [...realEntries, ...autoCardRegenerations];
  combined.sort(compareChronological);

  let runningAvailable = roundCurrency(config.limiteCredito);
  return combined.map((tx) => {
    const efecto = tx.tipo === 'egreso' ? -tx.monto : tx.monto;
    runningAvailable = roundCurrency(runningAvailable + efecto);
    return {
      ...tx,
      efecto: roundCurrency(efecto),
      saldoAcumulado: runningAvailable,
    };
  });
}

export function calculateAccountSummary(
  transactions: Transaction[],
  account: LiquidAccountType,
  autoBankDeductions: AutoLedgerEntry[] = []
): AccountSummary {
  let ingresos = 0;
  let gastos = 0;
  let transferenciasRecibidas = 0;
  let transferenciasEnviadas = 0;
  let cantidadMovimientos = 0;

  for (const tx of transactions) {
    if (tx.tipo === 'ingreso' && tx.cuenta === account) {
      ingresos = roundCurrency(ingresos + tx.monto);
      cantidadMovimientos += 1;
    } else if (tx.tipo === 'egreso' && tx.cuenta === account) {
      gastos = roundCurrency(gastos + tx.monto);
      cantidadMovimientos += 1;
    } else if (tx.tipo === 'transferencia') {
      if (tx.cuenta === account) {
        transferenciasEnviadas = roundCurrency(transferenciasEnviadas + tx.monto);
        cantidadMovimientos += 1;
      } else if (tx.cuentaDestino === account) {
        transferenciasRecibidas = roundCurrency(transferenciasRecibidas + tx.monto);
        cantidadMovimientos += 1;
      }
    }
  }

  if (account === 'banco') {
    for (const auto of autoBankDeductions) {
      transferenciasEnviadas = roundCurrency(transferenciasEnviadas + auto.monto);
      cantidadMovimientos += 1;
    }
  }

  const saldoActual = roundCurrency(
    ingresos + transferenciasRecibidas - gastos - transferenciasEnviadas
  );

  return {
    saldoActual,
    ingresos,
    gastos,
    transferenciasRecibidas,
    transferenciasEnviadas,
    cantidadMovimientos,
  };
}

export function calculateCategoryBreakdown(transactions: Transaction[]): CategoryBreakdown[] {
  const map = new Map<string, { total: number; cantidad: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.tipo !== 'egreso') continue;
    grandTotal = roundCurrency(grandTotal + tx.monto);
    const prev = map.get(tx.categoria) ?? { total: 0, cantidad: 0 };
    map.set(tx.categoria, {
      total: roundCurrency(prev.total + tx.monto),
      cantidad: prev.cantidad + 1,
    });
  }

  return Array.from(map.entries())
    .map(([categoria, data]) => ({
      categoria,
      total: data.total,
      cantidad: data.cantidad,
      porcentaje: grandTotal > 0 ? roundCurrency((data.total / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function getTotalOperationalExpenses(transactions: Transaction[]): number {
  return roundCurrency(
    transactions
      .filter((tx) => tx.tipo === 'egreso')
      .reduce((sum, tx) => sum + tx.monto, 0)
  );
}