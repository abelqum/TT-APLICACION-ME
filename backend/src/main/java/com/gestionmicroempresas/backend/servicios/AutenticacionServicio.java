
package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.RespuestaSesion;
import com.gestionmicroempresas.backend.dto.SolicitudInicioSesion;
import com.gestionmicroempresas.backend.entidades.EstadoEmpresa;
import com.gestionmicroempresas.backend.entidades.Usuario;
import com.gestionmicroempresas.backend.excepciones.CredencialesInvalidasExcepcion;
import com.gestionmicroempresas.backend.repositorios.UsuarioRepositorio;

import org.springframework.security.crypto.password.PasswordEncoder;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AutenticacionServicio {

    private final UsuarioRepositorio usuarioRepositorio;
    private final PasswordEncoder codificadorContrasenas;
    private final TokenServicio tokenServicio;

    public AutenticacionServicio(
            UsuarioRepositorio usuarioRepositorio,
            PasswordEncoder codificadorContrasenas,
            TokenServicio tokenServicio
    ) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.codificadorContrasenas = codificadorContrasenas;
        this.tokenServicio = tokenServicio;
    }

    @Transactional(readOnly = true)
    public ResultadoInicioSesion iniciarSesion(
            SolicitudInicioSesion solicitud
    ) {

        String correo = solicitud.correo()
                .trim()
                .toLowerCase(Locale.ROOT);

        Usuario usuario = usuarioRepositorio
                .findByCorreoIgnoreCase(correo)
                .orElseThrow(CredencialesInvalidasExcepcion::new);

        if (!codificadorContrasenas.matches(
                solicitud.contrasena(),
                usuario.getContrasenaHash()
        )) {
            throw new CredencialesInvalidasExcepcion();
        }

        verificarUsuarioHabilitado(usuario);

        String token = tokenServicio.generarToken(usuario);

        return new ResultadoInicioSesion(
                RespuestaSesion.desdeUsuario(usuario),
                token
        );
    }

    @Transactional(readOnly = true)
    public RespuestaSesion obtenerSesionActual(
            UsuarioAutenticado usuario
    ) {

        if (usuario == null) {
            throw new CredencialesInvalidasExcepcion();
        }

        return new RespuestaSesion(
                usuario.id(),
                usuario.nombre(),
                usuario.correo(),
                usuario.rol().name(),
                new RespuestaSesion.EmpresaResumen(
                        usuario.empresaId(),
                        usuario.nombreEmpresa()
                )
        );
    }


    private void verificarUsuarioHabilitado(Usuario usuario) {

        if (!usuario.isActivo()) {
            throw new CredencialesInvalidasExcepcion();
        }

        if (usuario.getEmpresa().getEstado()
                != EstadoEmpresa.ACTIVA) {
            throw new CredencialesInvalidasExcepcion();
        }
    }

    public record ResultadoInicioSesion(
            RespuestaSesion usuario,
            String token
    ) {
    }
}
