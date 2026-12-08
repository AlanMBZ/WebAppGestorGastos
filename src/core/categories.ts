import { ExpenseCategory } from '../types/finance';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Comida, antojos y bebidas',
  'Herramientas, electrónica y papelería',
  'Transporte y movilidad',
  'Salud y gimnasio',
  'Libros y hobbies',
  'Súper, ropa y hogar',
  'Suscripciones y plataformas',
  'Mascota y cuidado personal',
  'Tanda y compromisos',
  'Telefonía y saldo',
  'Otros',
];

export const CATEGORY_STYLES: Record<string, { badge: string; hex: [number, number, number] }> = {
  'Comida, antojos y bebidas': { badge: 'bg-amber-100 text-amber-800', hex: [217, 119, 6] },
  'Herramientas, electrónica y papelería': { badge: 'bg-blue-100 text-blue-800', hex: [37, 99, 235] },
  'Transporte y movilidad': { badge: 'bg-cyan-100 text-cyan-800', hex: [8, 145, 178] },
  'Salud y gimnasio': { badge: 'bg-emerald-100 text-emerald-800', hex: [5, 150, 105] },
  'Libros y hobbies': { badge: 'bg-violet-100 text-violet-800', hex: [124, 58, 237] },
  'Súper, ropa y hogar': { badge: 'bg-indigo-100 text-indigo-800', hex: [79, 70, 229] },
  'Suscripciones y plataformas': { badge: 'bg-pink-100 text-pink-800', hex: [219, 39, 119] },
  'Mascota y cuidado personal': { badge: 'bg-teal-100 text-teal-800', hex: [13, 148, 136] },
  'Tanda y compromisos': { badge: 'bg-orange-100 text-orange-800', hex: [234, 88, 12] },
  'Telefonía y saldo': { badge: 'bg-sky-100 text-sky-800', hex: [2, 132, 199] },
  Otros: { badge: 'bg-slate-100 text-slate-700', hex: [71, 85, 105] },
  Ingresos: { badge: 'bg-green-100 text-green-800', hex: [22, 163, 74] },
  'Transferencia interna': { badge: 'bg-purple-100 text-purple-800', hex: [147, 51, 234] },
};