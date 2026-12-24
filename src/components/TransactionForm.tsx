import { useState } from 'react';
import { ArrowLeftRight, CreditCard, Plus, Save, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../core/categories';
import { getCurrentLocalDateTime } from '../core/financeEngine';
import type {
  AccountType,
  CreditCardConfig,
  LiquidAccountType,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finance';

interface TransactionFormProps {
  creditCardConfig: CreditCardConfig;
  editingTransaction: Transaction | null;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
  onUpdate: (tx: Transaction) => void;
  onCancelEdit: () => void;
}

export function TransactionForm({
  creditCardConfig,
  editingTransaction,
  onAdd,
  onUpdate,
  onCancelEdit,
}: TransactionFormProps) {
  const initialDate = getCurrentLocalDateTime().fecha;

  const [tipo, setTipo] = useState<TransactionType>(editingTransaction?.tipo ?? 'egreso');
  const [concepto, setConcepto] = useState(editingTransaction?.concepto ?? '');
  const [monto, setMonto] = useState(editingTransaction ? String(editingTransaction.monto) : '');
  const [fecha, setFecha] = useState(editingTransaction?.fecha ?? initialDate);
  const [cuenta, setCuenta] = useState<AccountType>(editingTransaction?.cuenta ?? 'cartera');
  const [cuentaDestino, setCuentaDestino] = useState<AccountType>(
    editingTransaction?.cuentaDestino ??
      (editingTransaction?.cuenta === 'cartera' ? 'banco' : 'cartera')
  );
  const [categoria, setCategoria] = useState<TransactionCategory>(
    editingTransaction?.categoria ?? EXPENSE_CATEGORIES[0]
  );
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (nextTipo: TransactionType) => {
    setTipo(nextTipo);
    setError(null);
    if (nextTipo === 'ingreso') {
      if (cuenta === 'credito') setCuenta('banco');
      setCategoria(INCOME_CATEGORIES[0]);
    } else if (nextTipo === 'egreso') {
      setCategoria(EXPENSE_CATEGORIES[0]);
    } else {
      const origin: LiquidAccountType = cuenta === 'cartera' ? 'cartera' : 'banco';
      setCuenta(origin);
      const nextDest: AccountType = origin === 'cartera' ? 'banco' : 'cartera';
      setCuentaDestino(nextDest);
      setCategoria('Transferencia interna');
    }
  };

  const handleOriginChange = (nextOrigin: AccountType) => {
    setCuenta(nextOrigin);
    if (tipo === 'transferencia') {
      const dest: AccountType =
        cuentaDestino === nextOrigin
          ? nextOrigin === 'banco'
            ? 'cartera'
            : 'banco'
          : cuentaDestino;
      setCuentaDestino(dest);
      setCategoria(
        dest === 'credito' ? 'Pago de tarjeta de crédito' : 'Transferencia interna'
      );
    }
  };

  const handleDestChange = (nextDest: AccountType) => {
    setCuentaDestino(nextDest);
    setCategoria(
      nextDest === 'credito' ? 'Pago de tarjeta de crédito' : 'Transferencia interna'
    );
  };

  const categoriesForType =
    tipo === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const transferDestinations: Array<{ value: AccountType; label: string }> =
    cuenta === 'cartera'
      ? [
          { value: 'banco', label: 'Cuenta Bancaria' },
          { value: 'credito', label: `Pagar ${creditCardConfig.nombre}` },
        ]
      : [
          { value: 'cartera', label: 'Cartera (Efectivo)' },
          { value: 'credito', label: `Pagar ${creditCardConfig.nombre}` },
        ];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanConcept = concepto.trim();
    const parsedAmount = Number(monto);

    if (!cleanConcept) {
      setError('Escribe un concepto para el movimiento.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('El monto debe ser mayor a $0.00.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    const hora = editingTransaction?.hora ?? getCurrentLocalDateTime().hora;
    const finalCategoria: TransactionCategory =
      tipo === 'transferencia'
        ? cuentaDestino === 'credito'
          ? 'Pago de tarjeta de crédito'
          : 'Transferencia interna'
        : categoria;

    const payload: Omit<Transaction, 'id'> = {
      fecha,
      hora,
      concepto: cleanConcept,
      monto: Math.round(parsedAmount * 100) / 100,
      tipo,
      cuenta,
      ...(tipo === 'transferencia' ? { cuentaDestino } : {}),
      categoria: finalCategoria,
    };

    if (editingTransaction) {
      onUpdate({ ...payload, id: editingTransaction.id });
    } else {
      onAdd(payload);
      setConcepto('');
      setMonto('');
      setFecha(getCurrentLocalDateTime().fecha);
    }
    setError(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingTransaction ? 'Editar Movimiento' : 'Registrar Movimiento'}
          </h2>
          {editingTransaction && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancelar
            </button>
          )}
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleTypeChange('egreso')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tipo === 'egreso'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Egreso
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('ingreso')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tipo === 'ingreso'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ingreso
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('transferencia')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tipo === 'transferencia'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Traspaso
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              {tipo === 'ingreso'
                ? 'Concepto del ingreso'
                : tipo === 'transferencia'
                  ? 'Concepto del traspaso / pago'
                  : 'Nombre del gasto'}
            </label>
            <input
              type="text"
              value={concepto}
              onChange={(e) => {
                setConcepto(e.target.value);
                setError(null);
              }}
              placeholder={
                tipo === 'ingreso'
                  ? 'Ej. Nómina, Pago freelance...'
                  : tipo === 'transferencia'
                    ? `Ej. Retiro cajero, Abono ${creditCardConfig.nombre}...`
                    : 'Ej. Tacos, Gasolina, Recarga Mexi...'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Monto ($ MXN)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={monto}
              onChange={(e) => {
                setMonto(e.target.value);
                setError(null);
              }}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Fecha (automática)
            </label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          {/* Fuente */}
          <div className={tipo === 'egreso' ? 'lg:col-span-6' : 'lg:col-span-5'}>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              {tipo === 'transferencia' ? 'Cuenta de origen' : 'Fuente del movimiento'}
            </span>
            <div
              className={`grid gap-2 ${
                tipo === 'egreso' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  cuenta === 'cartera'
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="cuenta"
                  checked={cuenta === 'cartera'}
                  onChange={() => handleOriginChange('cartera')}
                  className="accent-emerald-600"
                />
                <span className="truncate">Cartera (Efectivo)</span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  cuenta === 'banco'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="cuenta"
                  checked={cuenta === 'banco'}
                  onChange={() => handleOriginChange('banco')}
                  className="accent-blue-600"
                />
                <span className="truncate">Cuenta Bancaria</span>
              </label>

              {tipo === 'egreso' && (
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition"
                  style={
                    cuenta === 'credito'
                      ? {
                          borderColor: creditCardConfig.colorHex,
                          backgroundColor: `${creditCardConfig.colorHex}14`,
                          color: '#0f172a',
                        }
                      : { borderColor: '#e2e8f0', backgroundColor: '#ffffff', color: '#334155' }
                  }
                >
                  <input
                    type="radio"
                    name="cuenta"
                    checked={cuenta === 'credito'}
                    onChange={() => handleOriginChange('credito')}
                    style={{ accentColor: creditCardConfig.colorHex }}
                  />
                  <CreditCard
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: creditCardConfig.colorHex }}
                  />
                  <span className="truncate">{creditCardConfig.nombre}</span>
                </label>
              )}
            </div>
          </div>

          {/* Categoría o Destino */}
          <div className={tipo === 'egreso' ? 'lg:col-span-3' : 'lg:col-span-4'}>
            {tipo === 'transferencia' ? (
              <>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Cuenta destino
                </label>
                <select
                  value={cuentaDestino}
                  onChange={(e) => handleDestChange(e.target.value as AccountType)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                >
                  {transferDestinations.map((dest) => (
                    <option key={dest.value} value={dest.value}>
                      {dest.label}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Categoría
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as TransactionCategory)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                >
                  {categoriesForType.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="lg:col-span-3">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
            >
              {editingTransaction ? (
                <>
                  <Save className="h-4 w-4" />
                  Guardar cambios
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Agregar
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}