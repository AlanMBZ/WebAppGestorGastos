import {
  AccountSummary,
  AccountType,
  CategoryBreakdown,
  StatementLedgerRow,
  Transaction,
  TransactionCategory,
  TransactionKind,
} from '../types/finance';

const VALID_KINDS = new Set<TransactionKind>(['egreso', 'ingreso', 'transferencia']);
const VALID_ACCOUNTS = new Set<AccountType>(['banco', 'cartera']);

const round2 = (value: number): number => Math.round(value * 100) / 100 || 0;

export const getCurrentLocalDateTime = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return { fecha: `${yyyy}-${mm}-${dd}`, hora: `${hh}:${min}` };
};

export const sanitizeTransaction = (raw: unknown): Transaction | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.tipo !== 'string' || !VALID_KINDS.has(obj.tipo as TransactionKind)) {
    return null;
  }
  if (typeof obj.cuenta !== 'string' || !VALID_ACCOUNTS.has(obj.cuenta as AccountType)) {
    return null;
  }
  if (typeof obj.concepto !== 'string' || obj.concepto.trim().length === 0) {
    return null;
  }
  if (typeof obj.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(obj.fecha.trim())) {
    return null;
  }
  if (typeof obj.monto !== 'number' || !Number.isFinite(obj.monto) || obj.monto <= 0) {
    return null;
  }

  const tipo = obj.tipo as TransactionKind;
  const cuenta = obj.cuenta as AccountType;
  const id =
    typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim()
      : crypto.randomUUID();
  const hora =
    typeof obj.hora === 'string' && obj.hora.trim().length > 0
      ? obj.hora.trim()
      : undefined;

  let categoria: TransactionCategory = 'Otros';
  let cuentaDestino: AccountType | undefined = undefined;

  if (tipo === 'ingreso') {
    categoria = 'Ingresos';
  } else if (tipo === 'transferencia') {
    categoria = 'Transferencia interna';
    const rawDest = obj.cuentaDestino;
    cuentaDestino =
      typeof rawDest === 'string' &&
      VALID_ACCOUNTS.has(rawDest as AccountType) &&
      rawDest !== cuenta
        ? (rawDest as AccountType)
        : cuenta === 'banco'
        ? 'cartera'
        : 'banco';
  } else if (typeof obj.categoria === 'string' && obj.categoria.trim().length > 0) {
    categoria = obj.categoria.trim() as TransactionCategory;
  }

  return {
    id,
    fecha: obj.fecha.trim(),
    ...(hora ? { hora } : {}),
    concepto: obj.concepto.trim(),
    monto: round2(obj.monto),
    tipo,
    cuenta,
    ...(cuentaDestino ? { cuentaDestino } : {}),
    categoria,
  };
};

export const calculateAccountSummary = (
  transactions: Transaction[],
  account: AccountType
): AccountSummary => {
  let ingresos = 0;
  let egresos = 0;
  let transferenciasRecibidas = 0;
  let transferenciasEnviadas = 0;

  for (const tx of transactions) {
    if (tx.tipo === 'ingreso' && tx.cuenta === account) {
      ingresos += tx.monto;
    } else if (tx.tipo === 'egreso' && tx.cuenta === account) {
      egresos += tx.monto;
    } else if (tx.tipo === 'transferencia') {
      if (tx.cuenta === account) transferenciasEnviadas += tx.monto;
      if (tx.cuentaDestino === account) transferenciasRecibidas += tx.monto;
    }
  }

  return {
    ingresos: round2(ingresos),
    egresos: round2(egresos),
    transferenciasRecibidas: round2(transferenciasRecibidas),
    transferenciasEnviadas: round2(transferenciasEnviadas),
    saldoActual: round2(ingresos + transferenciasRecibidas - egresos - transferenciasEnviadas),
  };
};

export const buildAccountLedger = (
  transactions: Transaction[],
  account: AccountType
): StatementLedgerRow[] => {
  const relevant = transactions
    .map((tx, idx) => ({ tx, idx }))
    .filter(
      ({ tx }) =>
        tx.cuenta === account ||
        (tx.tipo === 'transferencia' && tx.cuentaDestino === account)
    )
    .sort((a, b) => {
      const cmp = `${a.tx.fecha} ${a.tx.hora ?? '00:00'}`.localeCompare(
        `${b.tx.fecha} ${b.tx.hora ?? '00:00'}`
      );
      return cmp !== 0 ? cmp : a.idx - b.idx;
    })
    .map(({ tx }) => tx);

  let runningBalance = 0;
  return relevant.map((tx) => {
    let efecto = 0;
    if (tx.tipo === 'ingreso') efecto = tx.monto;
    else if (tx.tipo === 'egreso') efecto = -tx.monto;
    else if (tx.tipo === 'transferencia') {
      efecto = tx.cuentaDestino === account ? tx.monto : -tx.monto;
    }
    runningBalance = round2(runningBalance + efecto);
    return {
      ...tx,
      efectoEnCuenta: round2(efecto),
      saldoAcumulado: runningBalance,
    };
  });
};

export const groupExpensesByCategory = (
  transactions: Transaction[],
  accountFilter?: AccountType
): CategoryBreakdown[] => {
  const expenses = transactions.filter(
    (tx) => tx.tipo === 'egreso' && (!accountFilter || tx.cuenta === accountFilter)
  );
  const totalExpenses = expenses.reduce((acc, tx) => acc + tx.monto, 0);

  const map = new Map<string, { cantidad: number; total: number }>();
  for (const tx of expenses) {
    const current = map.get(tx.categoria) ?? { cantidad: 0, total: 0 };
    map.set(tx.categoria, {
      cantidad: current.cantidad + 1,
      total: round2(current.total + tx.monto),
    });
  }

  return Array.from(map.entries())
    .map(([categoria, data]) => ({
      categoria,
      cantidad: data.cantidad,
      total: data.total,
      porcentaje: totalExpenses > 0 ? (data.total / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
};