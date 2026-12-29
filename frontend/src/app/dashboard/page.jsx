"use client";

import PanelFinancieroDemo from "@/componentes/dashboard/inicio/PanelFinancieroDemo";
import PanelOperativoEmpleado from "@/componentes/dashboard/inicio/PanelOperativoEmpleado";
import { useSesionDashboard } from "@/contextos/ContextoSesionDashboard";

export default function PaginaDashboard() {
  const { usuario } = useSesionDashboard();

  if (usuario?.rol === "EMPLEADO") {
    return <PanelOperativoEmpleado usuario={usuario} />;
  }

  return <PanelFinancieroDemo usuario={usuario} />;
}
