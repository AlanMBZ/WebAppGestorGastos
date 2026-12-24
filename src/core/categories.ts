import type { CreditCardConfig, TransactionCategory } from '../types/finance';

export const EXPENSE_CATEGORIES: TransactionCategory[] = [
  'Comida, antojos y bebidas',
  'Transporte y movilidad',
  'Servicios y suscripciones',
  'Compras personales',
  'Salud y farmacia',
  'Entretenimiento y videojuegos',
  'Educación y trabajo',
  'Otros gastos',
];

export const INCOME_CATEGORIES: TransactionCategory[] = [
  'Ingreso / Nómina',
  'Otros ingresos',
];

export const CATEGORY_BADGE_CLASSES: Record<string, string> = {
  'Comida, antojos y bebidas': 'bg-amber-50 text-amber-700 border-amber-200',
  'Transporte y movilidad': 'bg-sky-50 text-sky-700 border-sky-200',
  'Servicios y suscripciones': 'bg-violet-50 text-violet-700 border-violet-200',
  'Compras personales': 'bg-pink-50 text-pink-700 border-pink-200',
  'Salud y farmacia': 'bg-rose-50 text-rose-700 border-rose-200',
  'Entretenimiento y videojuegos': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Educación y trabajo': 'bg-blue-50 text-blue-700 border-blue-200',
  'Otros gastos': 'bg-slate-100 text-slate-700 border-slate-200',
  'Ingreso / Nómina': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Otros ingresos': 'bg-teal-50 text-teal-700 border-teal-200',
  'Transferencia interna': 'bg-slate-100 text-slate-600 border-slate-200',
  'Pago de tarjeta de crédito': 'bg-cyan-50 text-cyan-800 border-cyan-200',
};

export const CREDIT_CARD_COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'Azul cian', hex: '#0891b2' },
  { label: 'Cian brillante', hex: '#06b6d4' },
  { label: 'Azul cielo', hex: '#0284c7' },
  { label: 'Turquesa', hex: '#0d9488' },
  { label: 'Índigo', hex: '#4f46e5' },
  { label: 'Violeta', hex: '#7c3aed' },
  { label: 'Pizarra', hex: '#334155' },
];

export const DEFAULT_CREDIT_CARD_CONFIG: CreditCardConfig = {
  nombre: 'BBVA Vive',
  limiteCredito: 1000,
  diaCorte: 10,
  diasAnticipacion: 1,
  colorHex: '#0891b2',
  descuentoAutomatico: true,
};

export function getCategoryBadgeClass(categoria: string): string {
  return CATEGORY_BADGE_CLASSES[categoria] ?? 'bg-slate-100 text-slate-700 border-slate-200';
}