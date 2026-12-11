
package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.RespuestaProveedor;
import com.gestionmicroempresas.backend.dto.SolicitudProveedor;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.*;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@Service
public class ProveedoresServicio {

    private final NamedParameterJdbcTemplate jdbc;
    private final ContextoEmpresaServicio contexto;

    public ProveedoresServicio(
            NamedParameterJdbcTemplate jdbc,
            ContextoEmpresaServicio contexto
    ) {
        this.jdbc = jdbc;
        this.contexto = contexto;
    }

    public record PaginaProveedores(
            List<RespuestaProveedor> content,
            int number,
            int size,
            long totalElements,
            int totalPages
    ) {
    }

    // =========================================
    // USUARIO Y EMPRESA
    // =========================================

    private Long empresa(Jwt jwt) {

        var usuario = contexto.obtenerUsuario(jwt);

        if (!"ADMIN".equals(
                String.valueOf(usuario.getRol()))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para administrar proveedores."
            );
        }

        return usuario.getEmpresa().getId();
    }

    // =========================================
    // MAPEO DE RESULTADOS
    // =========================================

    private RespuestaProveedor mapear(
            ResultSet rs,
            int fila
    ) throws SQLException {

        return new RespuestaProveedor(
                rs.getLong("id"),
                rs.getString("nombre"),
                rs.getString("rfc"),
                rs.getString("correo"),
                rs.getString("telefono"),
                rs.getBoolean("activo")
        );
    }

    // =========================================
    // CONSULTA PARA SELECTORES EN EGRESOS
    // =========================================

    @Transactional(readOnly = true)
    public List<RespuestaProveedor> listar(
            Jwt jwt,
            String buscar
    ) {

        Long empresaId = empresa(jwt);

        return jdbc.query(
                """
                SELECT id, nombre, rfc,
                       correo, telefono, activo
                FROM proveedores
                WHERE empresa_id = :empresaId
                  AND activo = TRUE
                  AND (
                      :buscar = ''
                      OR POSITION(
                          :buscar IN LOWER(nombre)
                      ) > 0
                      OR POSITION(
                          :buscar IN LOWER(
                              COALESCE(rfc, '')
                          )
                      ) > 0
                  )
                ORDER BY nombre, id
                LIMIT 60
                """,
                Map.of(
                        "empresaId", empresaId,
                        "buscar", normalizarBusqueda(buscar)
                ),
                this::mapear
        );
    }

    // =========================================
    // LISTADO PAGINADO
    // =========================================

    @Transactional(readOnly = true)
    public PaginaProveedores listarPagina(
            Jwt jwt,
            String buscar,
            int page,
            int size
    ) {

        Long empresaId = empresa(jwt);

        if (
                page < 0
                        || size < 1
                        || size > 100
        ) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Paginación inválida."
            );
        }

        String condicion = """
                FROM proveedores
                WHERE empresa_id = :empresaId
                  AND activo = TRUE
                  AND (
                      :buscar = ''
                      OR POSITION(
                          :buscar IN LOWER(nombre)
                      ) > 0
                      OR POSITION(
                          :buscar IN LOWER(
                              COALESCE(rfc, '')
                          )
                      ) > 0
                  )
                """;

        MapSqlParameterSource parametros =
                new MapSqlParameterSource()
                        .addValue("empresaId", empresaId)
                        .addValue(
                                "buscar",
                                normalizarBusqueda(buscar)
                        );

        Long cantidad = jdbc.queryForObject(
                "SELECT COUNT(*) " + condicion,
                parametros,
                Long.class
        );

        long total = cantidad == null ? 0 : cantidad;

        int totalPaginas =
                (int) Math.ceil(total / (double) size);

        long desplazamiento = (long) page * size;

        parametros
                .addValue("limite", size)
                .addValue("desplazamiento", desplazamiento);

        List<RespuestaProveedor> registros =
                jdbc.query(
                        """
                        SELECT id, nombre, rfc,
                               correo, telefono, activo
                        """ +
                                condicion +
                                """
                                ORDER BY nombre, id
                                LIMIT :limite
                                OFFSET :desplazamiento
                                """,
                        parametros,
                        this::mapear
                );

        return new PaginaProveedores(
                registros,
                page,
                size,
                total,
                totalPaginas
        );
    }

    // =========================================
    // REGISTRAR
    // =========================================

    @Transactional
    public RespuestaProveedor registrar(
            Jwt jwt,
            SolicitudProveedor datos
    ) {

        Long empresaId = empresa(jwt);

        String sql = """
                INSERT INTO proveedores (
                    empresa_id, nombre,
                    rfc, correo, telefono
                )
                VALUES (
                    :empresaId, :nombre,
                    :rfc, :correo, :telefono
                )
                RETURNING id
                """;

        Long id = jdbc.queryForObject(
                sql,
                parametrosProveedor(empresaId, datos),
                Long.class
        );

        return consultarInterno(empresaId, id);
    }

    // =========================================
    // ACTUALIZAR
    // =========================================

    @Transactional
    public RespuestaProveedor actualizar(
            Jwt jwt,
            Long id,
            SolicitudProveedor datos
    ) {

        Long empresaId = empresa(jwt);

        MapSqlParameterSource parametros =
                parametrosProveedor(empresaId, datos)
                        .addValue("id", id);

        int filas = jdbc.update(
                """
                UPDATE proveedores
                SET nombre = :nombre,
                    rfc = :rfc,
                    correo = :correo,
                    telefono = :telefono,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE empresa_id = :empresaId
                  AND id = :id
                  AND activo = TRUE
                """,
                parametros
        );

        if (filas != 1) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Proveedor no encontrado."
            );
        }

        return consultarInterno(empresaId, id);
    }

    // =========================================
    // DESACTIVAR
    // =========================================

    @Transactional
    public void desactivar(
            Jwt jwt,
            Long id
    ) {

        Long empresaId = empresa(jwt);

        // La comprobación y la desactivación se
        // ejecutan en una transacción. Esto no
        // elimina físicamente el historial.

        Long operaciones = jdbc.queryForObject(
                """
                SELECT COUNT(*)
                FROM egresos
                WHERE empresa_id = :empresaId
                  AND proveedor_id = :id
                """,
                Map.of(
                        "empresaId", empresaId,
                        "id", id
                ),
                Long.class
        );

        if (operaciones != null && operaciones > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El proveedor tiene egresos relacionados y no puede eliminarse."
            );
        }

        int filas = jdbc.update(
                """
                UPDATE proveedores
                SET activo = FALSE,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE empresa_id = :empresaId
                  AND id = :id
                  AND activo = TRUE
                """,
                Map.of(
                        "empresaId", empresaId,
                        "id", id
                )
        );

        if (filas != 1) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Proveedor no encontrado."
            );
        }
    }

    // =========================================
    // CONSULTA INTERNA
    // =========================================

    private RespuestaProveedor consultarInterno(
            Long empresaId,
            Long id
    ) {

        List<RespuestaProveedor> registros =
                jdbc.query(
                        """
                        SELECT id, nombre, rfc,
                               correo, telefono, activo
                        FROM proveedores
                        WHERE empresa_id = :empresaId
                          AND id = :id
                        """,
                        Map.of(
                                "empresaId", empresaId,
                                "id", id
                        ),
                        this::mapear
                );

        if (registros.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Proveedor no encontrado."
            );
        }

        return registros.getFirst();
    }

    private MapSqlParameterSource parametrosProveedor(
            Long empresaId,
            SolicitudProveedor datos
    ) {

        return new MapSqlParameterSource()
                .addValue("empresaId", empresaId)
                .addValue(
                        "nombre",
                        datos.nombre().trim()
                )
                .addValue(
                        "rfc",
                        limpiar(datos.rfc()) == null
                                ? null
                                : limpiar(datos.rfc()).toUpperCase()
                )
                .addValue("correo", limpiar(datos.correo()))
                .addValue("telefono", limpiar(datos.telefono()));
    }

    private String normalizarBusqueda(String buscar) {
        return buscar == null
                ? ""
                : buscar.trim().toLowerCase();
    }

    private String limpiar(String valor) {
        return valor == null || valor.isBlank()
                ? null
                : valor.trim();
    }
}
