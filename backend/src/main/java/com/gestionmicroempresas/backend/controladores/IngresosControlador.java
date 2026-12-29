package com.gestionmicroempresas.backend.controladores;

import com.gestionmicroempresas.backend.dto.*;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;
import com.gestionmicroempresas.backend.servicios.IngresosConsultasServicio;
import com.gestionmicroempresas.backend.servicios.IngresosEdicionServicio;
import com.gestionmicroempresas.backend.servicios.IngresosServicio;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ingresos")
public class IngresosControlador {

    private final IngresosServicio ingresosServicio;
    private final IngresosConsultasServicio consultasServicio;
    private final IngresosEdicionServicio edicionServicio;

    public IngresosControlador(
            IngresosServicio ingresosServicio,
            IngresosConsultasServicio consultasServicio,
            IngresosEdicionServicio edicionServicio
    ) {
        this.ingresosServicio = ingresosServicio;
        this.consultasServicio = consultasServicio;
        this.edicionServicio = edicionServicio;
    }

    // ==========================================
    // REGISTRAR INGRESO
    // ==========================================

    @PostMapping
    public ResponseEntity<RespuestaIngreso> registrarIngreso(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody SolicitudIngreso solicitud
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        ingresosServicio.registrarIngreso(
                                usuario,
                                solicitud
                        )
                );
    }

    // ==========================================
    // HISTORIAL FILTRADO
    // ==========================================

    @GetMapping
    public Page<ResumenIngreso> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {

        FiltroIngresos filtro =
                FiltroIngresos.desdeParametros(parametros);

        int pagina = FiltroIngresos.entero(
                parametros,
                "page",
                0
        );

        int tamano = FiltroIngresos.entero(
                parametros,
                "size",
                20
        );

        return consultasServicio.listar(
                usuario,
                filtro,
                pagina,
                tamano
        );
    }

    // ==========================================
    // RESUMEN DE IMPORTES
    // ==========================================

    @GetMapping("/resumen")
    public ResumenFiltradoIngresos resumen(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {

        return consultasServicio.resumen(
                usuario,
                FiltroIngresos.desdeParametros(parametros)
        );
    }

    // ==========================================
    // DATOS PARA REPORTE PDF
    // ==========================================

    @GetMapping("/reporte")
    public ReporteFiltradoIngresos reporte(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {

        return consultasServicio.reporte(
                usuario,
                FiltroIngresos.desdeParametros(parametros)
        );
    }

    // ==========================================
    // CONSULTAR UN INGRESO
    // ==========================================

    @GetMapping("/{id}")
    public RespuestaIngreso consultarIngreso(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {

        return ingresosServicio.consultarIngreso(
                usuario,
                id
        );
    }

    // ==========================================
    // ACTUALIZAR UN INGRESO
    // ==========================================

    @PutMapping("/{id}")
    public RespuestaIngreso actualizarIngreso(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody SolicitudIngreso solicitud
    ) {

        return edicionServicio.actualizar(
                usuario,
                id,
                solicitud
        );
    }

    // ==========================================
    // CANCELAR UN INGRESO
    // ==========================================

    @PostMapping("/{id}/cancelar")
    public RespuestaIngreso cancelarIngreso(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {

        return edicionServicio.cancelar(
                usuario,
                id
        );
    }
}
