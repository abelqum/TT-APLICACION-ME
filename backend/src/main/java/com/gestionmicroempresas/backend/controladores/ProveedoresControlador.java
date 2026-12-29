package com.gestionmicroempresas.backend.controladores;

import com.gestionmicroempresas.backend.dto.RespuestaProveedor;
import com.gestionmicroempresas.backend.dto.SolicitudProveedor;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;
import com.gestionmicroempresas.backend.servicios.ProveedoresServicio;
import com.gestionmicroempresas.backend.servicios.ProveedoresServicio.PaginaProveedores;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(name = "buscar", defaultValue = "") String buscar
    ) {
        return servicio.listar(usuario, buscar);
    }

    // Administracion paginada.

    @GetMapping("/pagina")
    public PaginaProveedores listarPagina(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(name = "buscar", defaultValue = "") String buscar,
            @RequestParam(name = "page", defaultValue = "0") int pagina,
            @RequestParam(name = "size", defaultValue = "10") int tamano
    ) {
        return servicio.listarPagina(
                usuario,
                buscar,
                pagina,
                tamano
        );
    }

    @PostMapping
    public ResponseEntity<RespuestaProveedor> registrar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody SolicitudProveedor datos
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(servicio.registrar(usuario, datos));
    }

    @PutMapping("/{id}")
    public RespuestaProveedor actualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody SolicitudProveedor datos
    ) {
        return servicio.actualizar(usuario, id, datos);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desactivar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        servicio.desactivar(usuario, id);
        return ResponseEntity.noContent().build();
    }
}
