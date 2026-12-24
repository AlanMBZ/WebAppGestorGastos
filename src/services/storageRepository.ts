import { sanitizeTransaction } from '../core/financeEngine';
import { Transaction } from '../types/finance';

const STORAGE_KEY = 'estado_cuenta_personal_v1';

export const storageRepository = {
  loadAll(): Transaction[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => sanitizeTransaction(item))
        .filter((tx): tx is Transaction => tx !== null);
    } catch (error) {
      console.error('Error leyendo localStorage:', error);
      return [];
    }
  },

  saveAll(transactions: Transaction[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (error) {
      console.error('Error guardando en localStorage:', error);
    }
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};