package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.RespuestaProveedor;
import com.gestionmicroempresas.backend.dto.SolicitudProveedor;
import com.gestionmicroempresas.backend.seguridad.UsuarioAutenticado;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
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

    private Long empresa(UsuarioAutenticado usuario) {
        contexto.exigirAdministrador(usuario);
        return contexto.obtenerEmpresaId(usuario);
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
            UsuarioAutenticado usuario,
            String buscar
    ) {

        Long empresaId = empresa(usuario);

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
            UsuarioAutenticado usuario,
            String buscar,
            int page,
            int size
    ) {

        Long empresaId = empresa(usuario);

        if (page < 0 || size < 1 || size > 100) {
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
                        .addValue("buscar", normalizarBusqueda(buscar));

        Long cantidad = jdbc.queryForObject(
                "SELECT COUNT(*) " + condicion,
                parametros,
                Long.class
        );

        long total = cantidad == null ? 0 : cantidad;

        int totalPaginas = (int) Math.ceil(total / (double) size);

        long desplazamiento = (long) page * size;

        parametros
                .addValue("limite", size)
                .addValue("desplazamiento", desplazamiento);

        List<RespuestaProveedor> registros = jdbc.query(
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
            UsuarioAutenticado usuario,
            SolicitudProveedor datos
    ) {

        Long empresaId = empresa(usuario);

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
            UsuarioAutenticado usuario,
            Long id,
            SolicitudProveedor datos
    ) {

        Long empresaId = empresa(usuario);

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
            UsuarioAutenticado usuario,
            Long id
    ) {

        Long empresaId = empresa(usuario);

        // La comprobacion y la desactivacion se ejecutan en una transaccion.
        // Esto no elimina fisicamente el historial.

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

        List<RespuestaProveedor> registros = jdbc.query(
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
        String rfcLimpio = limpiar(datos.rfc());

        return new MapSqlParameterSource()
                .addValue("empresaId", empresaId)
                .addValue("nombre", datos.nombre().trim())
                .addValue(
                        "rfc",
                        rfcLimpio == null ? null : rfcLimpio.toUpperCase()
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
