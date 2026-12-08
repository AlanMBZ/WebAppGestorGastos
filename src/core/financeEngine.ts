import {
  AccountSummary,
  AccountType,
  CategoryBreakdown,
  StatementLedgerRow,
  Transaction,
} from '../types/finance';

export const getCurrentLocalDateTime = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return { fecha: `${yyyy}-${mm}-${dd}`, hora: `${hh}:${min}` };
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
    ingresos,
    egresos,
    transferenciasRecibidas,
    transferenciasEnviadas,
    saldoActual: ingresos + transferenciasRecibidas - egresos - transferenciasEnviadas,
  };
};

export const buildAccountLedger = (
  transactions: Transaction[],
  account: AccountType
): StatementLedgerRow[] => {
  const relevant = transactions
    .filter(
      (tx) =>
        tx.cuenta === account ||
        (tx.tipo === 'transferencia' && tx.cuentaDestino === account)
    )
    .sort((a, b) => `${a.fecha} ${a.hora ?? '00:00'}`.localeCompare(`${b.fecha} ${b.hora ?? '00:00'}`));

  let runningBalance = 0;
  return relevant.map((tx) => {
    let efecto = 0;
    if (tx.tipo === 'ingreso') efecto = tx.monto;
    else if (tx.tipo === 'egreso') efecto = -tx.monto;
    else if (tx.tipo === 'transferencia') {
      efecto = tx.cuentaDestino === account ? tx.monto : -tx.monto;
    }
    runningBalance += efecto;
    return {
      ...tx,
      efectoEnCuenta: efecto,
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
      total: current.total + tx.monto,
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