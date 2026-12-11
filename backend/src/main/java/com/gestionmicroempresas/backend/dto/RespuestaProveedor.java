
package com.gestionmicroempresas.backend.dto;

public record RespuestaProveedor(
        Long id,
        String nombre,
        String rfc,
        String correo,
        String telefono,
        boolean activo
) {
}
