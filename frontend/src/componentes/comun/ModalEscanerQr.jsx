"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ScanLine,
  VideoOff,
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

import ModalBase from "@/componentes/comun/ModalBase";

export default function ModalEscanerQr({
  titulo = "Escáner QR",
  subtitulo = "Apunta la cámara al código QR del artículo.",

  alCerrar,
  alLeerCodigo,
}) {
  const reactId = useId();
  const idContenedor = `lector-qr-${reactId.replace(/:/g, "")}`;

  const [estadoCamara, setEstadoCamara] = useState("INICIANDO"); // INICIANDO | ACTIVA | ERROR
  const [aviso, setAviso] = useState(null); // { tipo: "exito" | "error", texto: string }

  const alLeerRef = useRef(alLeerCodigo);
  const alCerrarRef = useRef(alCerrar);

  useEffect(() => {
    alLeerRef.current = alLeerCodigo;
    alCerrarRef.current = alCerrar;
  }, [alLeerCodigo, alCerrar]);

  useEffect(() => {
    let cancelado = false;
    let procesando = false;
    let bloqueadoHasta = 0;
    let lector = null;
    let promesaInicio = null;

    async function detenerLector() {
      if (!lector) return;

      const instancia = lector;
      lector = null;

      try {
        if (promesaInicio) {
          await promesaInicio.catch(() => {});
        }
        if (instancia.isScanning) {
          await instancia.stop();
        }
      } catch {
        // Ya estaba detenido
      }

      try {
        instancia.clear();
      } catch {
        // Nodo ya desmontado
      }
    }

    // Espera breve para evitar doble inicialización de cámara en React StrictMode
    const temporizador = setTimeout(() => {
      if (cancelado) return;

      const nodo = document.getElementById(idContenedor);
      if (nodo) {
        nodo.innerHTML = "";
      }

      lector = new Html5Qrcode(idContenedor);

      promesaInicio = lector
        .start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
          },
          async (textoDecodificado) => {
            if (cancelado || procesando || Date.now() < bloqueadoHasta) {
              return;
            }

            const limpio = String(textoDecodificado || "")
              .trim()
              .toUpperCase();

            if (!limpio) return;

            procesando = true;

            try {
              const resultado = (await alLeerRef.current?.(limpio)) ?? {
                ok: true,
              };

              if (cancelado) return;

              if (resultado.ok) {
                await detenerLector();
                alCerrarRef.current?.();
                return;
              }

              setAviso({
                tipo: "error",
                texto:
                  resultado.mensaje ||
                  `Código "${limpio}" no coincide con ningún artículo.`,
              });
              bloqueadoHasta = Date.now() + 1200;
              procesando = false;
            } catch (error) {
              if (!cancelado) {
                setAviso({
                  tipo: "error",
                  texto:
                    error?.message || "No se pudo procesar el código leído.",
                });
                bloqueadoHasta = Date.now() + 1200;
                procesando = false;
              }
            }
          },
          () => {},
        )
        .then(() => {
          if (cancelado) {
            return detenerLector();
          }
          setEstadoCamara("ACTIVA");
          return undefined;
        })
        .catch(() => {
          if (!cancelado) {
            setEstadoCamara("ERROR");
            setAviso({
              tipo: "error",
              texto:
                "No se pudo acceder a la cámara. Verifica los permisos del navegador.",
            });
          }
        });
    }, 60);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
      detenerLector();
    };
  }, [idContenedor]);

  return (
    <ModalBase
      titulo={titulo}
      subtitulo={subtitulo}
      icono={ScanLine}
      ancho="md"
      alCerrar={alCerrar}
    >
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-slate-950">
          <div id={idContenedor} className="min-h-[300px] w-full" />

          {estadoCamara === "INICIANDO" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-white">
              <Camera size={32} className="animate-pulse text-emerald-400" />
              <p className="text-xs font-bold">Iniciando cámara...</p>
            </div>
          )}

          {estadoCamara === "ERROR" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 p-6 text-center text-white">
              <VideoOff size={34} className="text-amber-400" />
              <p className="text-xs font-bold leading-relaxed text-slate-200">
                {aviso?.texto}
              </p>
            </div>
          )}
        </div>

        {estadoCamara === "ACTIVA" && aviso && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
              aviso.tipo === "exito"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {aviso.tipo === "exito" ? (
              <CheckCircle2
                size={15}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
            ) : (
              <AlertCircle
                size={15}
                className="mt-0.5 shrink-0 text-amber-700"
              />
            )}
            <span>{aviso.texto}</span>
          </div>
        )}
      </div>
    </ModalBase>
  );
}
