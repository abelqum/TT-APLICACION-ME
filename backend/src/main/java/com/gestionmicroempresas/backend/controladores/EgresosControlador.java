package com.gestionmicroempresas.backend.controladores;

import com.gestionmicroempresas.backend.dto.DatosEgreso.*;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;
import com.gestionmicroempresas.backend.servicios.EgresosServicio;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/egresos")
public class EgresosControlador {

    private final EgresosServicio servicio;

    public EgresosControlador(
            EgresosServicio servicio
    ) {
        this.servicio = servicio;
    }

    @PostMapping
    public ResponseEntity<Consulta> registrar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody Solicitud datos
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(servicio.registrar(usuario, datos));
    }

    @GetMapping
    public Pagina listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.listar(usuario, parametros);
    }

    @GetMapping("/resumen")
    public Resumen resumen(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.resumen(usuario, parametros);
    }

    @GetMapping("/reporte")
    public Reporte reporte(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.reporte(usuario, parametros);
    }

    @GetMapping("/{id}")
    public Consulta consultar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        return servicio.consultar(usuario, id);
    }

    @PutMapping("/{id}")
    public Consulta actualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody Solicitud datos
    ) {
        return servicio.actualizar(usuario, id, datos);
    }

    @PostMapping("/{id}/cancelar")
    public Consulta cancelar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        return servicio.cancelar(usuario, id);
    }
}
