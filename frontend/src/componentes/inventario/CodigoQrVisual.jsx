"use client";

import { useEffect, useState } from "react";
import { Download, QrCode } from "lucide-react";
import QRCode from "qrcode";

export default function CodigoQrVisual({
  codigo,
  tamano = 148,
  permitirDescarga = true,
}) {
  const texto = String(codigo || "INV-DEMO");
  const [urlImagen, setUrlImagen] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelado = false;

    QRCode.toDataURL(texto, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((dataUrl) => {
        if (!cancelado) {
          setUrlImagen(dataUrl);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setUrlImagen("");
          setError(true);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [texto]);

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
      <div
        style={{ width: tamano, height: tamano }}
        className="flex items-center justify-center overflow-hidden rounded-lg bg-white"
      >
        {urlImagen ? (
          <img
            src={urlImagen}
            alt={`Código QR ${texto}`}
            className="h-full w-full object-contain"
          />
        ) : error ? (
          <QrCode size={42} className="text-slate-300" />
        ) : (
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-brand-700" />
        )}
      </div>

      <span className="mt-2 font-mono text-[10px] font-black tracking-wider text-slate-600">
        {texto}
      </span>

      {permitirDescarga && urlImagen && (
        <a
          href={urlImagen}
          download={`${texto}.png`}
          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase text-slate-700 transition hover:bg-slate-200"
        >
          <Download size={12} />
          Descargar QR
        </a>
      )}
    </div>
  );
}
