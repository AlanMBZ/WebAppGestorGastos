import { useEffect, useMemo, useState } from 'react';
import {
  buildAccountLedger,
  calculateAccountSummary,
  groupExpensesByCategory,
} from '../core/financeEngine';
import { storageRepository } from '../services/storageRepository';
import { Transaction } from '../types/finance';

export const useFinanceStore = () => {
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    storageRepository.loadAll()
  );

  useEffect(() => {
    storageRepository.saveAll(transactions);
  }, [transactions]);

  const addTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
      ...tx,
      id: crypto.randomUUID(),
    };
    setTransactions((prev) => [newTx, ...prev]);
  };

  const updateTransaction = (updated: Transaction) => {
    setTransactions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const deleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
  };

  const importTransactions = (incoming: Transaction[], mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setTransactions(incoming);
      return incoming.length;
    }
    let addedCount = 0;
    setTransactions((prev) => {
      const existingIds = new Set(prev.map((t) => t.id));
      const uniqueNew = incoming.filter((t) => !existingIds.has(t.id));
      addedCount = uniqueNew.length;
      return [...uniqueNew, ...prev];
    });
    return addedCount;
  };

  const bankSummary = useMemo(
    () => calculateAccountSummary(transactions, 'banco'),
    [transactions]
  );

  const walletSummary = useMemo(
    () => calculateAccountSummary(transactions, 'cartera'),
    [transactions]
  );

  const bankLedger = useMemo(
    () => buildAccountLedger(transactions, 'banco'),
    [transactions]
  );

  const walletLedger = useMemo(
    () => buildAccountLedger(transactions, 'cartera'),
    [transactions]
  );

  const categoryBreakdown = useMemo(
    () => groupExpensesByCategory(transactions),
    [transactions]
  );

  return {
    transactions,
    bankSummary,
    walletSummary,
    bankLedger,
    walletLedger,
    categoryBreakdown,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
  };
};