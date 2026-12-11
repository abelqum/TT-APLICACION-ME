
package com.gestionmicroempresas.backend.controladores;

import com.gestionmicroempresas.backend.dto.DatosEgreso.*;
import com.gestionmicroempresas.backend.servicios.EgresosServicio;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody Solicitud datos
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(servicio.registrar(jwt, datos));
    }

    @GetMapping
    public Pagina listar(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.listar(jwt, parametros);
    }

    @GetMapping("/resumen")
    public Resumen resumen(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.resumen(jwt, parametros);
    }

    @GetMapping("/reporte")
    public Reporte reporte(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam Map<String, String> parametros
    ) {
        return servicio.reporte(jwt, parametros);
    }

    @GetMapping("/{id}")
    public Consulta consultar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        return servicio.consultar(jwt, id);
    }

    @PutMapping("/{id}")
    public Consulta actualizar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody Solicitud datos
    ) {
        return servicio.actualizar(jwt, id, datos);
    }

    @PostMapping("/{id}/cancelar")
    public Consulta cancelar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        return servicio.cancelar(jwt, id);
    }
}
