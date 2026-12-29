package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.entidades.Empresa;
import com.gestionmicroempresas.backend.entidades.Rol;
import com.gestionmicroempresas.backend.entidades.Usuario;
import com.gestionmicroempresas.backend.repositorios.EmpresaRepositorio;
import com.gestionmicroempresas.backend.repositorios.UsuarioRepositorio;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
public class ContextoEmpresaServicio {

    private final EmpresaRepositorio empresaRepositorio;
    private final UsuarioRepositorio usuarioRepositorio;

    public ContextoEmpresaServicio(
            EmpresaRepositorio empresaRepositorio,
            UsuarioRepositorio usuarioRepositorio
    ) {
        this.empresaRepositorio = empresaRepositorio;
        this.usuarioRepositorio = usuarioRepositorio;
    }

    public UsuarioAutenticado exigirUsuario(
            UsuarioAutenticado usuario
    ) {
        if (usuario == null) {
            throw new AccessDeniedException(
                    "Debes iniciar sesión."
            );
        }

        return usuario;
    }

    public void exigirAdministrador(
            UsuarioAutenticado usuario
    ) {
        UsuarioAutenticado autenticado = exigirUsuario(usuario);

        if (autenticado.rol() != Rol.ADMIN) {
            throw new AccessDeniedException(
                    "No tienes permiso para realizar esta operación."
            );
        }
    }

    public Long obtenerEmpresaId(
            UsuarioAutenticado usuario
    ) {
        return exigirUsuario(usuario).empresaId();
    }

    public Empresa obtenerReferenciaEmpresa(
            UsuarioAutenticado usuario
    ) {
        return empresaRepositorio.getReferenceById(
                obtenerEmpresaId(usuario)
        );
    }

    public Usuario obtenerReferenciaUsuario(
            UsuarioAutenticado usuario
    ) {
        return usuarioRepositorio.getReferenceById(
                exigirUsuario(usuario).id()
        );
    }
}
