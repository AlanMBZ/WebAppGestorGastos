export type AccountType = 'banco' | 'cartera';
export type TransactionKind = 'egreso' | 'ingreso' | 'transferencia';

export type ExpenseCategory =
  | 'Comida, antojos y bebidas'
  | 'Herramientas, electrónica y papelería'
  | 'Transporte y movilidad'
  | 'Salud y gimnasio'
  | 'Libros y hobbies'
  | 'Súper, ropa y hogar'
  | 'Suscripciones y plataformas'
  | 'Mascota y cuidado personal'
  | 'Tanda y compromisos'
  | 'Telefonía y saldo'
  | 'Otros';

export type TransactionCategory = ExpenseCategory | 'Ingresos' | 'Transferencia interna';

export interface Transaction {
  id: string;
  fecha: string; // Formato YYYY-MM-DD
  hora?: string; // Formato HH:mm
  concepto: string;
  monto: number;
  tipo: TransactionKind;
  cuenta: AccountType;
  cuentaDestino?: AccountType; // Solo aplica cuando tipo === 'transferencia'
  categoria: TransactionCategory;
}

export interface AccountSummary {
  ingresos: number;
  egresos: number;
  transferenciasRecibidas: number;
  transferenciasEnviadas: number;
  saldoActual: number;
}

export interface CategoryBreakdown {
  categoria: string;
  cantidad: number;
  total: number;
  porcentaje: number;
}

export interface StatementLedgerRow extends Transaction {
  efectoEnCuenta: number;
  saldoAcumulado: number;
}