"use client";

import { Info, RotateCcw } from "lucide-react";

export default function AvisoPrototipo({ modulo, mensaje, alRestaurar }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="flex items-start gap-2.5">
        <Info size={18} className="mt-0.5 shrink-0 text-amber-700" />

        <p className="leading-snug">
          <strong className="font-bold">
            Prototipo visual TT1 · {modulo}:
          </strong>{" "}
          {mensaje ||
            "Esta vista funciona con datos de demostración locales. Los cambios no se guardan en la base de datos y se integrarán en TT2."}
        </p>
      </div>

      {typeof alRestaurar === "function" && (
        <button
          type="button"
          onClick={alRestaurar}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw size={14} />
          Restaurar datos demo
        </button>
      )}
    </div>
  );
}
