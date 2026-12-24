import { useState } from "react";
import { BalanceHeader } from "./components/BalanceHeader";
import { CreditCardModal } from "./components/CreditCardModal";
import { ExportImportBar } from "./components/ExportImportBar";
import { StatementTables } from "./components/StatementTables";
import { TransactionForm } from "./components/TransactionForm";
import { useFinanceStore } from "./hooks/useFinanceStore";
import type { Transaction } from "./types/finance";

export default function App() {
  const {
    transactions,
    creditCardConfig,
    creditSummary,
    bankLedger,
    walletLedger,
    creditLedger,
    bankSummary,
    walletSummary,
    categoryBreakdown,
    totalOperationalExpenses,
    consolidatedLiquidity,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateCreditCardConfig,
    importData,
  } = useFinanceStore();

  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);

  const exportContext = {
    transactions,
    creditCardConfig,
    creditSummary,
    bankSummary,
    walletSummary,
    consolidatedLiquidity,
    totalOperationalExpenses,
    bankLedger,
    walletLedger,
    creditLedger,
    categoryBreakdown,
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/chibi-2b.png"
              alt="Logo 2B Chibi"
              className="h-14 w-auto shrink-0 object-contain drop-shadow-xs sm:h-16"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Control Financiero y Estado de Cuenta
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Almacenamiento local automático · Respaldo portable en MD, JSON,
                TXT y PDF
              </p>
            </div>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-600 shadow-xs">
            {transactions.length}{" "}
            {transactions.length === 1 ? "registro" : "registros"}
          </span>
        </header>

        <BalanceHeader
          bankSummary={bankSummary}
          walletSummary={walletSummary}
          creditCardConfig={creditCardConfig}
          creditSummary={creditSummary}
          consolidatedLiquidity={consolidatedLiquidity}
          totalOperationalExpenses={totalOperationalExpenses}
          onOpenCreditConfig={() => setIsCreditModalOpen(true)}
        />

        <ExportImportBar exportContext={exportContext} onImport={importData} />

        <TransactionForm
          key={editingTransaction?.id ?? "new"}
          creditCardConfig={creditCardConfig}
          editingTransaction={editingTransaction}
          onAdd={addTransaction}
          onUpdate={(tx) => {
            updateTransaction(tx);
            setEditingTransaction(null);
          }}
          onCancelEdit={() => setEditingTransaction(null)}
        />

        <StatementTables
          bankLedger={bankLedger}
          walletLedger={walletLedger}
          creditLedger={creditLedger}
          creditCardConfig={creditCardConfig}
          creditSummary={creditSummary}
          categoryBreakdown={categoryBreakdown}
          onEdit={(tx) => {
            setEditingTransaction(tx);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={(id) => {
            deleteTransaction(id);
            if (editingTransaction?.id === id) setEditingTransaction(null);
          }}
          onOpenCreditConfig={() => setIsCreditModalOpen(true)}
        />
      </div>

      {isCreditModalOpen && (
        <CreditCardModal
          config={creditCardConfig}
          onSave={updateCreditCardConfig}
          onClose={() => setIsCreditModalOpen(false)}
        />
      )}
    </div>
  );
}
