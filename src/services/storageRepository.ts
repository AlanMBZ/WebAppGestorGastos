import { DEFAULT_CREDIT_CARD_CONFIG } from '../core/categories';
import { sanitizeCreditCardConfig, sanitizeTransaction } from '../core/financeEngine';
import type { CreditCardConfig, Transaction } from '../types/finance';

const TRANSACTIONS_KEY = 'estado_cuenta_personal_v1';
const CREDIT_CONFIG_KEY = 'estado_cuenta_credito_config_v1';

export const storageRepository = {
  loadTransactions(): Transaction[] {
    try {
      const raw = localStorage.getItem(TRANSACTIONS_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => sanitizeTransaction(item))
        .filter((item): item is Transaction => item !== null);
    } catch {
      return [];
    }
  },

  saveTransactions(transactions: Transaction[]): void {
    try {
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    } catch (error) {
      console.error('No se pudieron guardar los movimientos:', error);
    }
  },

  loadCreditCardConfig(): CreditCardConfig {
    try {
      const raw = localStorage.getItem(CREDIT_CONFIG_KEY);
      if (!raw) return { ...DEFAULT_CREDIT_CARD_CONFIG };
      return sanitizeCreditCardConfig(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_CREDIT_CARD_CONFIG };
    }
  },

  saveCreditCardConfig(config: CreditCardConfig): void {
    try {
      localStorage.setItem(
        CREDIT_CONFIG_KEY,
        JSON.stringify(sanitizeCreditCardConfig(config))
      );
    } catch (error) {
      console.error('No se pudo guardar la configuración de la tarjeta:', error);
    }
  },
};