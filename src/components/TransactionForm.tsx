import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Check, Plus, Save, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../core/categories';
import { getCurrentLocalDateTime } from '../core/financeEngine';
import {
  AccountType,
  ExpenseCategory,
  Transaction,
  TransactionCategory,
  TransactionKind,
} from '../types/finance';

interface TransactionFormProps {
  editingTx: Transaction | null;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
  onUpdate: (tx: Transaction) => void;
  onCancelEdit: () => void;
}

const isValidExpenseCategory = (value: string): value is ExpenseCategory =>
  EXPENSE_CATEGORIES.includes(value as ExpenseCategory);

export function TransactionForm({
  editingTx,
  onAdd,
  onUpdate,
  onCancelEdit,
}: TransactionFormProps) {
  const initialNow = getCurrentLocalDateTime();
  const hasLegacyCategory =
    editingTx?.tipo === 'egreso' && !isValidExpenseCategory(editingTx.categoria);

  const [tipo, setTipo] = useState<TransactionKind>(editingTx?.tipo ?? 'egreso');
  const [concepto, setConcepto] = useState(editingTx?.concepto ?? '');
  const [monto, setMonto] = useState(editingTx ? String(editingTx.monto) : '');
  const [cuenta, setCuenta] = useState<AccountType>(editingTx?.cuenta ?? 'cartera');
  const [categoria, setCategoria] = useState<ExpenseCategory>(() => {
    if (editingTx?.tipo === 'egreso' && isValidExpenseCategory(editingTx.categoria)) {
      return editingTx.categoria;
    }
    return hasLegacyCategory ? 'Otros' : EXPENSE_CATEGORIES[0];
  });
  const [fecha, setFecha] = useState(editingTx?.fecha ?? initialNow.fecha);
  const [hora, setHora] = useState(editingTx?.hora ?? initialNow.hora);

  const resetToNow = () => {
    const now = getCurrentLocalDateTime();
    setConcepto('');
    setMonto('');
    setFecha(now.fecha);
    setHora(now.hora);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numericAmount = parseFloat(monto);
    if (!concepto.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const now = getCurrentLocalDateTime();
    const finalFecha = fecha || now.fecha;
    const finalHora = hora || now.hora;

    let finalCategory: TransactionCategory = categoria;
    let cuentaDestino: AccountType | undefined = undefined;

    if (tipo === 'ingreso') {
      finalCategory = 'Ingresos';
    } else if (tipo === 'transferencia') {
      finalCategory = 'Transferencia interna';
      cuentaDestino = cuenta === 'banco' ? 'cartera' : 'banco';
    }

    if (editingTx) {
      onUpdate({
        id: editingTx.id,
        tipo,
        concepto: concepto.trim(),
        monto: numericAmount,
        cuenta,
        ...(cuentaDestino ? { cuentaDestino } : {}),
        categoria: finalCategory,
        fecha: finalFecha,
        hora: finalHora,
      });
      onCancelEdit();
    } else {
      onAdd({
        tipo,
        concepto: concepto.trim(),
        monto: numericAmount,
        cuenta,
        ...(cuentaDestino ? { cuentaDestino } : {}),
        categoria: finalCategory,
        fecha: finalFecha,
        hora: finalHora,
      });
      resetToNow();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">
          {editingTx ? 'Editar Movimiento' : 'Registrar Movimiento'}
        </h2>

        <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTipo('egreso')}
            className={`rounded-md px-3 py-1.5 transition ${
              tipo === 'egreso'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Egreso
          </button>
          <button
            type="button"
            onClick={() => setTipo('ingreso')}
            className={`rounded-md px-3 py-1.5 transition ${
              tipo === 'ingreso'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ingreso
          </button>
          <button
            type="button"
            onClick={() => setTipo('transferencia')}
            className={`flex items-center gap-1 rounded-md px-3 py-1.5 transition ${
              tipo === 'transferencia'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Traspaso
          </button>
        </div>
      </div>

      {hasLegacyCategory && tipo === 'egreso' && editingTx && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          La categoría anterior (<strong>{editingTx.categoria}</strong>) ya no existe en el
          catálogo actual. Se preseleccionó <strong>Otros</strong>; elige otra si deseas
          reclasificarlo.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {tipo === 'ingreso'
              ? 'Nombre del ingreso'
              : tipo === 'transferencia'
              ? 'Motivo del traspaso'
              : 'Nombre del gasto'}
          </label>
          <input
            type="text"
            required
            placeholder={
              tipo === 'ingreso'
                ? 'Ej. Quincena 15-Dic, Venta externa...'
                : tipo === 'transferencia'
                ? 'Ej. Retiro cajero, Devolución a tarjeta...'
                : 'Ej. Tacos, Gasolina, Recarga Mexi...'
            }
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Monto ($ MXN)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            placeholder="0.00"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Fecha (automática)
          </label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-slate-600">
            {tipo === 'transferencia' ? 'Cuenta de origen' : 'Fuente del movimiento'}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                cuenta === 'cartera'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <input
                type="radio"
                name="cuenta"
                checked={cuenta === 'cartera'}
                onChange={() => setCuenta('cartera')}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>Cartera (Efectivo)</span>
            </label>

            <label
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                cuenta === 'banco'
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <input
                type="radio"
                name="cuenta"
                checked={cuenta === 'banco'}
                onChange={() => setCuenta('banco')}
                className="h-4 w-4 accent-blue-600"
              />
              <span>Cuenta Bancaria</span>
            </label>
          </div>
          {tipo === 'transferencia' && (
            <p className="mt-1 text-xs text-purple-700">
              Destino automático:{' '}
              <strong>{cuenta === 'banco' ? 'Cartera (Efectivo)' : 'Cuenta Bancaria'}</strong>
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Categoría
          </label>
          {tipo === 'egreso' ? (
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as ExpenseCategory)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{tipo === 'ingreso' ? 'Ingresos' : 'Transferencia interna'}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {editingTx ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{editingTx ? 'Guardar' : 'Agregar'}</span>
          </button>
          {editingTx && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              title="Cancelar edición"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}