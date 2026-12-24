import { useState } from 'react';
import { BalanceHeader } from './components/BalanceHeader';
import { ExportImportBar } from './components/ExportImportBar';
import { StatementTables } from './components/StatementTables';
import { TransactionForm } from './components/TransactionForm';
import { useFinanceStore } from './hooks/useFinanceStore';
import { Transaction } from './types/finance';

export function App() {
  const {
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
  } = useFinanceStore();

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              Control Financiero y Estado de Cuenta
            </h1>
            <p className="text-xs text-slate-500">
              Almacenamiento local automático · Respaldo portable en MD, JSON, TXT y PDF
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {transactions.length} registros
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <BalanceHeader bank={bankSummary} wallet={walletSummary} />

        <ExportImportBar
          transactions={transactions}
          onImport={importTransactions}
        />

        <TransactionForm
          key={editingTx?.id ?? 'new'}
          editingTx={editingTx}
          onAdd={addTransaction}
          onUpdate={updateTransaction}
          onCancelEdit={() => setEditingTx(null)}
        />

        <StatementTables
          bankLedger={bankLedger}
          walletLedger={walletLedger}
          categoryBreakdown={categoryBreakdown}
          onEdit={(tx) => {
            setEditingTx(tx);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={deleteTransaction}
        />
      </main>
    </div>
  );
}

export default App;