package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.RespuestaEmpleado;
import com.gestionmicroempresas.backend.dto.SolicitudRegistroEmpleado;

import com.gestionmicroempresas.backend.entidades.Empresa;
import com.gestionmicroempresas.backend.entidades.Rol;
import com.gestionmicroempresas.backend.entidades.Usuario;

import com.gestionmicroempresas.backend.excepciones.CorreoYaRegistradoExcepcion;
import com.gestionmicroempresas.backend.repositorios.UsuarioRepositorio;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

@Service
public class UsuariosServicio {

    private final UsuarioRepositorio usuarioRepositorio;
    private final PasswordEncoder codificadorContrasenas;
    private final ContextoEmpresaServicio contextoEmpresaServicio;

    public UsuariosServicio(
            UsuarioRepositorio usuarioRepositorio,
            PasswordEncoder codificadorContrasenas,
            ContextoEmpresaServicio contextoEmpresaServicio
    ) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.codificadorContrasenas = codificadorContrasenas;
        this.contextoEmpresaServicio = contextoEmpresaServicio;
    }

    @Transactional
    public RespuestaEmpleado registrarEmpleado(
            UsuarioAutenticado usuario,
            SolicitudRegistroEmpleado solicitud
    ) {

        contextoEmpresaServicio.exigirAdministrador(usuario);

        Empresa empresa =
                contextoEmpresaServicio.obtenerReferenciaEmpresa(usuario);

        String nombre = solicitud.nombre().trim();

        String correo = solicitud.correo()
                .trim()
                .toLowerCase(Locale.ROOT);

        int longitudBytes = solicitud.contrasena()
                .getBytes(StandardCharsets.UTF_8).length;

        if (longitudBytes > 72) {
            throw new IllegalArgumentException(
                    "La contraseña es demasiado larga."
            );
        }

        if (usuarioRepositorio.existsByCorreoIgnoreCase(correo)) {
            throw new CorreoYaRegistradoExcepcion();
        }

        String contrasenaHash = codificadorContrasenas
                .encode(solicitud.contrasena());

        Usuario empleado = new Usuario(
                empresa,
                nombre,
                correo,
                contrasenaHash,
                Rol.EMPLEADO
        );

        empleado = usuarioRepositorio.saveAndFlush(empleado);

        return RespuestaEmpleado.desdeUsuario(empleado);
    }

    @Transactional(readOnly = true)
    public List<RespuestaEmpleado> listarEmpleados(
            UsuarioAutenticado usuario
    ) {

        contextoEmpresaServicio.exigirAdministrador(usuario);

        Long empresaId =
                contextoEmpresaServicio.obtenerEmpresaId(usuario);

        return usuarioRepositorio
                .findAllByEmpresa_IdAndRolOrderByNombreAsc(
                        empresaId,
                        Rol.EMPLEADO
                )
                .stream()
                .map(RespuestaEmpleado::desdeUsuario)
                .toList();
    }
}
