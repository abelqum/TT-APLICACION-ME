
package com.gestionmicroempresas.backend.controladores;

import com.gestionmicroempresas.backend.dto.*;
import com.gestionmicroempresas.backend.servicios.ProveedoresServicio;
import com.gestionmicroempresas.backend.servicios.ProveedoresServicio.PaginaProveedores;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/proveedores")
public class ProveedoresControlador {

    private final ProveedoresServicio servicio;

    public ProveedoresControlador(
            ProveedoresServicio servicio
    ) {
        this.servicio = servicio;
    }

    // Selector utilizado por Egresos.

    @GetMapping
    public List<RespuestaProveedor> listar(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "") String buscar
    ) {
        return servicio.listar(jwt, buscar);
    }

    // Administración paginada.

    @GetMapping("/pagina")
    public ProveedoresServicio.PaginaProveedores listarPagina(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "") String buscar,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return servicio.listarPagina(
                jwt,
                buscar,
                page,
                size
        );
    }

    @PostMapping
    public ResponseEntity<RespuestaProveedor> registrar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SolicitudProveedor datos
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(servicio.registrar(jwt, datos));
    }

    @PutMapping("/{id}")
    public RespuestaProveedor actualizar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SolicitudProveedor datos
    ) {
        return servicio.actualizar(jwt, id, datos);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        servicio.desactivar(jwt, id);
        return ResponseEntity.noContent().build();
    }
}
