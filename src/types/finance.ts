export type LiquidAccountType = 'banco' | 'cartera';
export type AccountType = LiquidAccountType | 'credito';
export type TransactionType = 'egreso' | 'ingreso' | 'transferencia';
export type ImportMode = 'merge' | 'replace';

export type TransactionCategory =
  | 'Comida, antojos y bebidas'
  | 'Transporte y movilidad'
  | 'Servicios y suscripciones'
  | 'Compras personales'
  | 'Salud y farmacia'
  | 'Entretenimiento y videojuegos'
  | 'Educación y trabajo'
  | 'Otros gastos'
  | 'Ingreso / Nómina'
  | 'Otros ingresos'
  | 'Transferencia interna'
  | 'Pago de tarjeta de crédito';

export interface Transaction {
  id: string;
  fecha: string; // YYYY-MM-DD
  hora?: string; // HH:mm
  concepto: string;
  monto: number;
  tipo: TransactionType;
  cuenta: AccountType;
  cuentaDestino?: AccountType;
  categoria: TransactionCategory;
}

export interface CreditCardConfig {
  nombre: string;
  limiteCredito: number;
  diaCorte: number; // 1..31
  diasAnticipacion: number; // 0..15 (1 = un día antes del corte)
  colorHex: string;
  descuentoAutomatico: boolean;
}

export interface StatementLedgerRow extends Transaction {
  efecto: number;
  saldoAcumulado: number;
  esAutomatico?: boolean;
  cicloCorte?: string;
}

export interface AccountSummary {
  saldoActual: number;
  ingresos: number;
  gastos: number;
  transferenciasRecibidas: number;
  transferenciasEnviadas: number;
  cantidadMovimientos: number;
}

export interface CreditCardSummary {
  limiteCredito: number;
  saldoUtilizadoCiclo: number;
  saldoDisponible: number;
  deudaNoApartada: number;
  apartadoBancoCicloActual: number;
  apartadoBancoTotal: number;
  deudaCicloActual: number;
  cicloActualId: string;
  fechaProximoCorte: string;
  fechaDescuentoProgramado: string;
  fechaRegeneracion: string;
  diasParaCorte: number;
  enVentanaAviso: boolean;
  montoAviso: number;
}

export interface CategoryBreakdown {
  categoria: string;
  total: number;
  porcentaje: number;
  cantidad: number;
}

export interface BackupPayloadV2 {
  version: 2;
  exportadoEl: string;
  totalRegistros: number;
  configuracionTarjeta: CreditCardConfig;
  movimientos: Transaction[];
}

export interface ImportResult {
  added: number;
  updated: number;
  total: number;
  configApplied: boolean;
  version: 1 | 2;
}