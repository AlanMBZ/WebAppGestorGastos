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
    setTransactions((prev) => [...prev, newTx]);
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
      const seen = new Set<string>();
      const deduped = incoming.filter((tx) => {
        if (seen.has(tx.id)) return false;
        seen.add(tx.id);
        return true;
      });
      setTransactions(deduped);
      return deduped.length;
    }

    const existingIds = new Set(transactions.map((t) => t.id));
    const seenIncoming = new Set<string>();
    const uniqueNew: Transaction[] = [];

    for (const tx of incoming) {
      if (!existingIds.has(tx.id) && !seenIncoming.has(tx.id)) {
        seenIncoming.add(tx.id);
        uniqueNew.push(tx);
      }
    }

    if (uniqueNew.length > 0) {
      setTransactions((prev) => {
        const currentIds = new Set(prev.map((t) => t.id));
        const toAdd = uniqueNew.filter((t) => !currentIds.has(t.id));
        return [...prev, ...toAdd];
      });
    }

    return uniqueNew.length;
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