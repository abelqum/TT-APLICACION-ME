package com.gestionmicroempresas.backend.seguridad;

import com.gestionmicroempresas.backend.entidades.Rol;
import com.gestionmicroempresas.backend.entidades.Usuario;

import org.springframework.security.core.AuthenticatedPrincipal;

public record UsuarioAutenticado(
        Long id,
        Long empresaId,
        String nombre,
        String correo,
        Rol rol,
        String nombreEmpresa
) implements AuthenticatedPrincipal {

    @Override
    public String getName() {
        return correo;
    }

    public static UsuarioAutenticado desde(Usuario usuario) {
        return new UsuarioAutenticado(
                usuario.getId(),
                usuario.getEmpresa().getId(),
                usuario.getNombre(),
                usuario.getCorreo(),
                usuario.getRol(),
                usuario.getEmpresa().getNombre()
        );
    }
}
