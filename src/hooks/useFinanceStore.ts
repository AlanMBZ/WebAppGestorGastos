import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildCreditCardLedger,
  buildLiquidAccountLedger,
  calculateAccountSummary,
  calculateCategoryBreakdown,
  computeCreditCycleData,
  getCurrentLocalDateTime,
  getTotalOperationalExpenses,
  roundCurrency,
  sanitizeCreditCardConfig,
  sanitizeTransaction,
} from '../core/financeEngine';
import { storageRepository } from '../services/storageRepository';
import type { CreditCardConfig, ImportMode, ImportResult, Transaction } from '../types/finance';

export function useFinanceStore() {
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    storageRepository.loadTransactions()
  );
  const [creditCardConfig, setCreditCardConfig] = useState<CreditCardConfig>(() =>
    storageRepository.loadCreditCardConfig()
  );
  const [todayISO, setTodayISO] = useState<string>(() => getCurrentLocalDateTime().fecha);

  useEffect(() => {
    storageRepository.saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    storageRepository.saveCreditCardConfig(creditCardConfig);
  }, [creditCardConfig]);

  // Refresca la fecha local si la pestaña queda abierta al cambiar de día
  useEffect(() => {
    const syncDate = () => {
      const next = getCurrentLocalDateTime().fecha;
      setTodayISO((prev) => (prev === next ? prev : next));
    };
    const interval = window.setInterval(syncDate, 60_000);
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  const addTransaction = useCallback((tx: Omit<Transaction, 'id'>) => {
    const sanitized = sanitizeTransaction({
      ...tx,
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    });
    if (!sanitized) return;
    setTransactions((prev) => [...prev, sanitized]);
  }, []);

  const updateTransaction = useCallback((updated: Transaction) => {
    const sanitized = sanitizeTransaction(updated);
    if (!sanitized) return;
    setTransactions((prev) => prev.map((tx) => (tx.id === sanitized.id ? sanitized : tx)));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }, []);

  const updateCreditCardConfig = useCallback((nextConfig: CreditCardConfig) => {
    setCreditCardConfig(sanitizeCreditCardConfig(nextConfig));
  }, []);

  const importData = useCallback(
    (
      incoming: Transaction[],
      mode: ImportMode,
      incomingConfig?: CreditCardConfig,
      version: 1 | 2 = 2
    ): ImportResult => {
      const validIncoming = incoming
        .map((item) => sanitizeTransaction(item))
        .filter((item): item is Transaction => item !== null);

      let added = 0;
      let updated = 0;
      let totalAfter = validIncoming.length;

      setTransactions((prev) => {
        if (mode === 'replace') {
          added = validIncoming.length;
          totalAfter = validIncoming.length;
          return validIncoming;
        }
        const map = new Map<string, Transaction>(prev.map((tx) => [tx.id, tx]));
        for (const tx of validIncoming) {
          if (map.has(tx.id)) {
            updated += 1;
          } else {
            added += 1;
          }
          map.set(tx.id, tx);
        }
        const merged = Array.from(map.values());
        totalAfter = merged.length;
        return merged;
      });

      let configApplied = false;
      if (incomingConfig) {
        setCreditCardConfig(sanitizeCreditCardConfig(incomingConfig));
        configApplied = true;
      }

      return {
        added,
        updated,
        total: totalAfter,
        configApplied,
        version,
      };
    },
    []
  );

  const creditCycleData = useMemo(
    () => computeCreditCycleData(transactions, creditCardConfig, todayISO),
    [transactions, creditCardConfig, todayISO]
  );

  const bankLedger = useMemo(
    () =>
      buildLiquidAccountLedger(transactions, 'banco', creditCycleData.autoBankDeductions),
    [transactions, creditCycleData.autoBankDeductions]
  );

  const walletLedger = useMemo(
    () => buildLiquidAccountLedger(transactions, 'cartera'),
    [transactions]
  );

  const creditLedger = useMemo(
    () =>
      buildCreditCardLedger(
        transactions,
        creditCardConfig,
        creditCycleData.autoCardRegenerations
      ),
    [transactions, creditCardConfig, creditCycleData.autoCardRegenerations]
  );

  const bankSummary = useMemo(
    () =>
      calculateAccountSummary(transactions, 'banco', creditCycleData.autoBankDeductions),
    [transactions, creditCycleData.autoBankDeductions]
  );

  const walletSummary = useMemo(
    () => calculateAccountSummary(transactions, 'cartera'),
    [transactions]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(transactions),
    [transactions]
  );

  const totalOperationalExpenses = useMemo(
    () => getTotalOperationalExpenses(transactions),
    [transactions]
  );

  const consolidatedLiquidity = useMemo(
    () =>
      roundCurrency(
        bankSummary.saldoActual +
          walletSummary.saldoActual -
          creditCycleData.summary.deudaNoApartada
      ),
    [
      bankSummary.saldoActual,
      walletSummary.saldoActual,
      creditCycleData.summary.deudaNoApartada,
    ]
  );

  return {
    transactions,
    creditCardConfig,
    creditSummary: creditCycleData.summary,
    bankLedger,
    walletLedger,
    creditLedger,
    bankSummary,
    walletSummary,
    categoryBreakdown,
    totalOperationalExpenses,
    consolidatedLiquidity,
    todayISO,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateCreditCardConfig,
    importData,
  };
}