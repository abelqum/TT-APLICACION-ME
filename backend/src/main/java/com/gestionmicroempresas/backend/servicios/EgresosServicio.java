
package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.DatosEgreso.*;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.*;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.*;

@Service
public class EgresosServicio {

    private final NamedParameterJdbcTemplate jdbc;
    private final ContextoEmpresaServicio contexto;

    private static final BigDecimal MAXIMO =
            new BigDecimal("999999999999.99");

    private static final Set<String> CATEGORIAS =
            Set.of(
                    "OPERACION",
                    "SERVICIOS",
                    "RENTA",
                    "NOMINA",
                    "COMPRAS",
                    "MANTENIMIENTO",
                    "IMPUESTOS",
                    "PUBLICIDAD",
                    "TRANSPORTE",
                    "OTROS"
            );

    private static final Set<String> METODOS =
            Set.of(
                    "EFECTIVO",
                    "TRANSFERENCIA",
                    "TARJETA_DEBITO",
                    "TARJETA_CREDITO",
                    "OTRO"
            );

    private static final Set<String> PERIODICIDADES =
            Set.of(
                    "MENSUAL",
                    "BIMESTRAL",
                    "TRIMESTRAL",
                    "ANUAL",
                    "OTRA"
            );

    private static final String ORIGEN = """
            FROM egresos e
            LEFT JOIN proveedores p
              ON p.id = e.proveedor_id
             AND p.empresa_id = e.empresa_id
            """;

    private static final String CAMPOS = """
            SELECT e.*,
                   p.nombre AS proveedor_nombre
            """;

    public EgresosServicio(
            NamedParameterJdbcTemplate jdbc,
            ContextoEmpresaServicio contexto
    ) {
        this.jdbc = jdbc;
        this.contexto = contexto;
    }

    // ==========================================
    // CONTEXTO Y AUTORIZACION
    // ==========================================

    private record Acceso(
            Long empresaId,
            Long usuarioId
    ) {
    }

    private Acceso acceso(Jwt jwt) {
        var usuario = contexto.obtenerUsuario(jwt);

        if (!"ADMIN".equals(
                String.valueOf(usuario.getRol()))) {
            throw error(
                    HttpStatus.FORBIDDEN,
                    "Solo el administrador puede gestionar egresos."
            );
        }

        return new Acceso(
                usuario.getEmpresa().getId(),
                usuario.getId()
        );
    }

    private ResponseStatusException error(
            HttpStatus estado,
            String mensaje
    ) {
        return new ResponseStatusException(
                estado, mensaje
        );
    }

    private String limpiar(String valor) {
        return valor == null || valor.isBlank()
                ? null
                : valor.trim();
    }

    // ==========================================
    // VALIDACIONES Y CALCULO DE LINEAS
    // ==========================================

    private record Linea(
            DetalleSolicitud dato,
            BigDecimal subtotal,
            BigDecimal iva,
            BigDecimal total
    ) {
    }

    private record Calculo(
            BigDecimal subtotal,
            BigDecimal iva,
            BigDecimal total,
            List<Linea> lineas,
            String integracion
    ) {
    }


    private Calculo calcular(Solicitud datos) {

        // ==========================================
        // 1. VALIDAR LA SOLICITUD
        // ==========================================

        if (datos == null) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "La solicitud del egreso es obligatoria."
            );
        }

        boolean compra = "COMPRA".equals(datos.tipoEgreso());

        boolean gastoOperativo =
                "GASTO_OPERATIVO".equals(datos.tipoEgreso());

        if (
                (!compra && !gastoOperativo)
                        || datos.categoria() == null
                        || !CATEGORIAS.contains(datos.categoria())
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Tipo de egreso o categoría inválidos."
            );
        }

        // ==========================================
        // 2. VALIDAR LOS DETALLES
        // ==========================================

        if (
                datos.detalles() == null
                        || datos.detalles().isEmpty()
                        || datos.detalles().size() > 100
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Debes registrar entre 1 y 100 conceptos."
            );
        }

        // ==========================================
        // 3. VALIDAR COMPRAS
        // ==========================================

        if (
                compra
                        && (
                        !"COMPRAS".equals(datos.categoria())
                                || datos.proveedorId() == null
                )
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "La compra requiere un proveedor y categoría COMPRAS."
            );
        }

        // ==========================================
        // 4. VALIDAR GASTOS OPERATIVOS
        // ==========================================

        if (
                gastoOperativo
                        && (
                        "COMPRAS".equals(datos.categoria())
                                || datos.detalles().size() != 1
                )
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "El gasto operativo requiere exactamente un concepto."
            );
        }

        // ==========================================
        // 5. INICIALIZAR TOTALES
        // ==========================================

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal iva = BigDecimal.ZERO;
        BigDecimal total = BigDecimal.ZERO;

        List<Linea> lineas = new ArrayList<>();

        boolean contieneProductos = false;

        // ==========================================
        // 6. RECORRER LOS CONCEPTOS
        // ==========================================

        for (DetalleSolicitud detalle : datos.detalles()) {

            // --------------------------------------
            // VALIDAR CAMPOS OBLIGATORIOS
            // --------------------------------------

            if (
                    detalle == null
                            || detalle.cantidad() == null
                            || detalle.precioUnitario() == null
                            || detalle.tasaIva() == null
                            || detalle.tipoConcepto() == null
                            || detalle.concepto() == null
                            || detalle.concepto().isBlank()
                            || detalle.unidadMedida() == null
                            || detalle.unidadMedida().isBlank()
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Hay conceptos incompletos."
                );
            }

            // --------------------------------------
            // VALIDAR LONGITUDES DE TEXTO
            // --------------------------------------

            if (
                    detalle.concepto().length() > 200
                            || detalle.unidadMedida().length() > 40
                            || (
                            detalle.claveArticulo() != null
                                    && detalle.claveArticulo().length() > 100
                    )
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Un concepto supera la longitud permitida."
                );
            }

            String tipo = detalle.tipoConcepto();

            // --------------------------------------
            // VALIDAR CONCEPTOS DE COMPRA
            // --------------------------------------

            if (
                    compra
                            && !"PRODUCTO".equals(tipo)
                            && !"SERVICIO".equals(tipo)
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Una compra requiere productos o servicios."
                );
            }

            // --------------------------------------
            // VALIDAR CONCEPTO OPERATIVO
            // --------------------------------------

            if (
                    gastoOperativo
                            && !"GASTO".equals(tipo)
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "El concepto operativo debe ser GASTO."
                );
            }

            // ======================================
            // 7. VALIDAR CANTIDAD, PRECIO E IVA
            // ======================================

            BigDecimal cantidad = detalle.cantidad();
            BigDecimal precio = detalle.precioUnitario();
            BigDecimal tasaIva = detalle.tasaIva();

            if (
                // Cantidad mayor que cero.
                    cantidad.signum() <= 0

                            // Máximo 3 decimales.
                            || cantidad.scale() > 3

                            // NUMERIC(12,3): máximo
                            // 9 dígitos enteros.
                            || cantidad.precision()
                            - cantidad.scale() > 9

                            // Precio mayor que cero.
                            || precio.signum() <= 0

                            // Máximo 2 decimales.
                            || precio.scale() > 2

                            // NUMERIC(14,2):
                            // máximo 12 dígitos enteros.
                            || precio.precision()
                            - precio.scale() > 12

                            // Precio máximo permitido.
                            || precio.compareTo(MAXIMO) > 0

                            // IVA no negativo.
                            || tasaIva.signum() < 0

                            // IVA no mayor que 100 %.
                            || tasaIva.compareTo(
                            BigDecimal.ONE
                    ) > 0

                            // Máximo 4 decimales
                            // para NUMERIC(5,4).
                            || tasaIva.scale() > 4
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Cantidad, precio o tasa de IVA inválidos."
                );
            }

            // --------------------------------------
            // DETECTAR PRODUCTOS
            // --------------------------------------

            if ("PRODUCTO".equals(tipo)) {
                contieneProductos = true;
            }

            // ======================================
            // 8. CALCULAR TOTAL DEL CONCEPTO
            // ======================================

            // El precio unitario ya incluye IVA.
            //
            // Total = cantidad * precio unitario.

            BigDecimal totalLinea = cantidad
                    .multiply(precio)
                    .setScale(
                            2,
                            RoundingMode.HALF_UP
                    );

            // --------------------------------------
            // VALIDAR IMPORTE
            // --------------------------------------

            if (
                    totalLinea.signum() <= 0
                            || totalLinea.compareTo(MAXIMO) > 0
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Importe de concepto fuera de rango."
                );
            }

            // ======================================
            // 9. EXTRAER SUBTOTAL E IVA
            // ======================================

            // Subtotal = total / (1 + tasa IVA).

            BigDecimal subtotalLinea = totalLinea.divide(
                    BigDecimal.ONE.add(tasaIva),
                    2,
                    RoundingMode.HALF_UP
            );

            // IVA = total - subtotal.

            BigDecimal ivaLinea = totalLinea.subtract(
                    subtotalLinea
            );

            // ======================================
            // 10. ACUMULAR IMPORTES
            // ======================================

            subtotal = subtotal.add(subtotalLinea);

            iva = iva.add(ivaLinea);

            total = total.add(totalLinea);

            // ======================================
            // 11. ALMACENAR LINEA CALCULADA
            // ======================================

            lineas.add(
                    new Linea(
                            detalle,
                            subtotalLinea,
                            ivaLinea,
                            totalLinea
                    )
            );
        }

        // ==========================================
        // 12. VALIDAR TOTALES GENERALES
        // ==========================================

        if (
                total.signum() <= 0
                        || total.compareTo(MAXIMO) > 0
                        || subtotal.compareTo(MAXIMO) > 0
                        || iva.compareTo(MAXIMO) > 0
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "El total del egreso está fuera del rango permitido."
            );
        }

        // ==========================================
        // 13. ESTADO DE INTEGRACION CON INVENTARIO
        // ==========================================

        // Si la compra contiene productos,
        // quedará preparada para una futura
        // integración con Inventario en TT2.
        //
        // Si solamente contiene servicios o gastos,
        // no necesita afectar existencias.

        String integracion = contieneProductos
                ? "SIN_INTEGRACION"
                : "NO_APLICA";

        // ==========================================
        // 14. DEVOLVER RESULTADO
        // ==========================================

        return new Calculo(
                subtotal,
                iva,
                total,
                lineas,
                integracion
        );
    }


    private void validarDatos(
            Long empresaId,
            Solicitud datos
    ) {

        if (
                !Set.of("PAGADO", "PENDIENTE")
                        .contains(datos.estadoPago())
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Estado de pago inválido."
            );
        }

        if ("PAGADO".equals(datos.estadoPago())) {

            if (
                    datos.fechaPago() == null
                            || datos.metodoPago() == null
                            || !METODOS.contains(datos.metodoPago())
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "El pago requiere fecha y método válidos."
                );
            }

        } else {

            if (
                    datos.fechaPago() != null
                            || limpiar(datos.metodoPago()) != null
                            || datos.proveedorId() == null
            ) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Un pendiente requiere proveedor y no debe tener datos de pago."
                );
            }
        }

        if (datos.proveedorId() != null) {

            Long cantidad = jdbc.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM proveedores
                    WHERE empresa_id = :empresa
                      AND id = :id
                      AND activo = TRUE
                    """,
                    Map.of(
                            "empresa", empresaId,
                            "id", datos.proveedorId()
                    ),
                    Long.class
            );

            if (cantidad == null || cantidad == 0) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "El proveedor no pertenece a tu empresa o está inactivo."
                );
            }
        }

        if (
                datos.tieneFactura() &&
                        (
                                datos.proveedorId() == null
                                        || limpiar(datos.numeroFactura()) == null
                        )
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "La factura externa requiere proveedor y número."
            );
        }

        if (
                datos.esRecurrente() &&
                        (
                                !"GASTO_OPERATIVO".equals(datos.tipoEgreso())
                                        || datos.periodicidad() == null
                                        || !PERIODICIDADES.contains(datos.periodicidad())
                        )
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Periodicidad recurrente inválida."
            );
        }
    }

    // ==========================================
    // PARAMETROS PARA INSERT Y UPDATE
    // ==========================================

    private MapSqlParameterSource parametros(
            Acceso acceso,
            Solicitud datos,
            Calculo calculo
    ) {

        String pagado = datos.estadoPago();

        return new MapSqlParameterSource()
                .addValue("empresa", acceso.empresaId())
                .addValue("usuario", acceso.usuarioId())
                .addValue("proveedor", datos.proveedorId())

                .addValue("tipo", datos.tipoEgreso())
                .addValue("categoria", datos.categoria())
                .addValue("fecha", datos.fecha())

                .addValue(
                        "fechaPago",
                        "PAGADO".equals(pagado)
                                ? datos.fechaPago()
                                : null
                )

                .addValue(
                        "vencimiento",
                        datos.fechaVencimiento()
                )

                .addValue("subtotal", calculo.subtotal())
                .addValue("iva", calculo.iva())
                .addValue("total", calculo.total())

                .addValue("estadoPago", pagado)

                .addValue(
                        "metodo",
                        "PAGADO".equals(pagado)
                                ? datos.metodoPago()
                                : null
                )

                .addValue("factura", datos.tieneFactura())

                .addValue(
                        "numeroFactura",
                        datos.tieneFactura()
                                ? limpiar(datos.numeroFactura())
                                : null
                )

                .addValue(
                        "uuid",
                        datos.tieneFactura()
                                ? limpiar(datos.uuidFiscal())
                                : null
                )

                .addValue(
                        "recurrente",
                        datos.esRecurrente()
                )

                .addValue(
                        "periodicidad",
                        datos.esRecurrente()
                                ? datos.periodicidad()
                                : null
                )

                .addValue(
                        "observaciones",
                        limpiar(datos.observaciones())
                )

                .addValue(
                        "integracion",
                        calculo.integracion()
                );
    }

    // ==========================================
    // REGISTRAR
    // ==========================================

    @Transactional
    public Consulta registrar(
            Jwt jwt,
            Solicitud datos
    ) {

        Acceso acceso = acceso(jwt);

        validarDatos(acceso.empresaId(), datos);
        Calculo calculo = calcular(datos);

        MapSqlParameterSource p =
                parametros(acceso, datos, calculo);

        Long id = jdbc.queryForObject(
                """
                INSERT INTO egresos (
                    empresa_id, registrado_por_id,
                    proveedor_id, tipo_egreso, categoria,
                    fecha, fecha_pago, fecha_vencimiento,
                    subtotal, iva, total,
                    estado_pago, metodo_pago,
                    tiene_factura, numero_factura,
                    uuid_fiscal, es_recurrente,
                    periodicidad, observaciones,
                    estado_integracion_inventario
                )
                VALUES (
                    :empresa, :usuario,
                    :proveedor, :tipo, :categoria,
                    :fecha, :fechaPago, :vencimiento,
                    :subtotal, :iva, :total,
                    :estadoPago, :metodo,
                    :factura, :numeroFactura,
                    :uuid, :recurrente,
                    :periodicidad, :observaciones,
                    :integracion
                )
                RETURNING id
                """,
                p,
                Long.class
        );

        guardarDetalles(
                acceso.empresaId(),
                id,
                calculo.lineas()
        );

        return consultarInterno(acceso.empresaId(), id);
    }

    // ==========================================
    // ACTUALIZAR
    // ==========================================

    @Transactional
    public Consulta actualizar(
            Jwt jwt,
            Long id,
            Solicitud datos
    ) {

        Acceso acceso = acceso(jwt);

        // Asegura que exista en la empresa.
        Consulta anterior = consultarInterno(
                acceso.empresaId(), id
        );

        if (
                "CANCELADO".equals(anterior.egreso().estado())
                        || "APLICADO".equals(
                        anterior.egreso()
                                .estadoIntegracionInventario()
                )
        ) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Este egreso no puede modificarse."
            );
        }

        validarDatos(acceso.empresaId(), datos);
        Calculo calculo = calcular(datos);

        MapSqlParameterSource p =
                parametros(acceso, datos, calculo)
                        .addValue("id", id);

        int actualizados = jdbc.update(
                """
                UPDATE egresos
                SET proveedor_id = :proveedor,
                    tipo_egreso = :tipo,
                    categoria = :categoria,
                    fecha = :fecha,
                    fecha_pago = :fechaPago,
                    fecha_vencimiento = :vencimiento,
                    subtotal = :subtotal,
                    iva = :iva,
                    total = :total,
                    estado_pago = :estadoPago,
                    metodo_pago = :metodo,
                    tiene_factura = :factura,
                    numero_factura = :numeroFactura,
                    uuid_fiscal = :uuid,
                    es_recurrente = :recurrente,
                    periodicidad = :periodicidad,
                    observaciones = :observaciones,
                    estado_integracion_inventario = :integracion,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE empresa_id = :empresa
                  AND id = :id
                  AND estado = 'REGISTRADO'
                  AND estado_integracion_inventario <> 'APLICADO'
                """,
                p
        );

        if (actualizados != 1) {
            throw error(
                    HttpStatus.CONFLICT,
                    "El egreso cambió y no puede actualizarse."
            );
        }

        jdbc.update(
                """
                DELETE FROM detalles_egreso
                WHERE empresa_id = :empresa
                  AND egreso_id = :id
                """,
                Map.of(
                        "empresa", acceso.empresaId(),
                        "id", id
                )
        );

        guardarDetalles(
                acceso.empresaId(),
                id,
                calculo.lineas()
        );

        return consultarInterno(acceso.empresaId(), id);
    }

    // ==========================================
    // GUARDAR DETALLES
    // ==========================================

    private void guardarDetalles(
            Long empresaId,
            Long egresoId,
            List<Linea> lineas
    ) {

        String sql = """
                INSERT INTO detalles_egreso (
                    empresa_id, egreso_id,
                    tipo_concepto, clave_articulo,
                    concepto, unidad_medida,
                    cantidad, precio_unitario, tasa_iva,
                    subtotal, iva, total
                )
                VALUES (
                    :empresa, :egreso,
                    :tipo, :clave,
                    :concepto, :unidad,
                    :cantidad, :precio, :tasa,
                    :subtotal, :iva, :total
                )
                """;

        for (Linea linea : lineas) {

            DetalleSolicitud d = linea.dato();

            MapSqlParameterSource p =
                    new MapSqlParameterSource()
                            .addValue("empresa", empresaId)
                            .addValue("egreso", egresoId)
                            .addValue("tipo", d.tipoConcepto())
                            .addValue(
                                    "clave",
                                    limpiar(d.claveArticulo())
                            )
                            .addValue(
                                    "concepto",
                                    d.concepto().trim()
                            )
                            .addValue(
                                    "unidad",
                                    d.unidadMedida().trim()
                            )
                            .addValue("cantidad", d.cantidad())
                            .addValue(
                                    "precio",
                                    d.precioUnitario()
                            )
                            .addValue("tasa", d.tasaIva())
                            .addValue(
                                    "subtotal",
                                    linea.subtotal()
                            )
                            .addValue("iva", linea.iva())
                            .addValue("total", linea.total());

            jdbc.update(sql, p);
        }
    }

    // ==========================================
    // CANCELACION LOGICA
    // ==========================================

    @Transactional
    public Consulta cancelar(Jwt jwt, Long id) {

        Acceso acceso = acceso(jwt);

        int filas = jdbc.update(
                """
                UPDATE egresos
                SET estado = 'CANCELADO',
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE empresa_id = :empresa
                  AND id = :id
                  AND estado = 'REGISTRADO'
                  AND estado_integracion_inventario <> 'APLICADO'
                """,
                Map.of(
                        "empresa", acceso.empresaId(),
                        "id", id
                )
        );

        if (filas != 1) {
            throw error(
                    HttpStatus.CONFLICT,
                    "No se pudo cancelar el egreso."
            );
        }

        return consultarInterno(acceso.empresaId(), id);
    }

    // ==========================================
    // MAPEO DE REGISTROS
    // ==========================================

    private LocalDate fecha(
            ResultSet rs,
            String columna
    ) throws SQLException {

        var valor = rs.getDate(columna);

        return valor == null
                ? null
                : valor.toLocalDate();
    }

    private Registro mapear(
            ResultSet rs,
            int fila
    ) throws SQLException {

        Long proveedor = rs.getObject(
                "proveedor_id", Long.class
        );

        return new Registro(
                rs.getLong("id"),
                rs.getString("folio"),
                rs.getString("tipo_egreso"),
                rs.getString("categoria"),
                proveedor,
                rs.getString("proveedor_nombre"),
                fecha(rs, "fecha"),
                fecha(rs, "fecha_pago"),
                fecha(rs, "fecha_vencimiento"),
                rs.getBigDecimal("subtotal"),
                rs.getBigDecimal("iva"),
                rs.getBigDecimal("total"),
                rs.getString("estado_pago"),
                rs.getString("metodo_pago"),
                rs.getBoolean("tiene_factura"),
                rs.getString("numero_factura"),
                rs.getString("uuid_fiscal"),
                rs.getBoolean("es_recurrente"),
                rs.getString("periodicidad"),
                rs.getString("observaciones"),
                rs.getString("estado"),
                rs.getString("estado_integracion_inventario"),
                rs.getTimestamp("creado_en")
                        .toInstant().toString()
        );
    }

    // ==========================================
    // CONSULTAR UN EGRESO
    // ==========================================

    @Transactional(readOnly = true)
    public Consulta consultar(Jwt jwt, Long id) {
        return consultarInterno(acceso(jwt).empresaId(), id);
    }

    private Consulta consultarInterno(
            Long empresaId,
            Long id
    ) {

        Map<String, ?> p = Map.of(
                "empresa", empresaId,
                "id", id
        );

        List<Registro> registros = jdbc.query(
                CAMPOS + ORIGEN + """
                WHERE e.empresa_id = :empresa
                  AND e.id = :id
                """,
                p,
                this::mapear
        );

        if (registros.isEmpty()) {
            throw error(
                    HttpStatus.NOT_FOUND,
                    "Egreso no encontrado."
            );
        }

        List<DetalleRespuesta> detalles =
                jdbc.query(
                        """
                        SELECT *
                        FROM detalles_egreso
                        WHERE empresa_id = :empresa
                          AND egreso_id = :id
                        ORDER BY id
                        """,
                        p,
                        (rs, fila) ->
                                new DetalleRespuesta(
                                        rs.getLong("id"),
                                        rs.getString("tipo_concepto"),
                                        rs.getString("clave_articulo"),
                                        rs.getString("concepto"),
                                        rs.getString("unidad_medida"),
                                        rs.getBigDecimal("cantidad"),
                                        rs.getBigDecimal("precio_unitario"),
                                        rs.getBigDecimal("tasa_iva"),
                                        rs.getBigDecimal("subtotal"),
                                        rs.getBigDecimal("iva"),
                                        rs.getBigDecimal("total")
                                )
                );

        return new Consulta(
                registros.getFirst(),
                detalles
        );
    }

    // ==========================================
    // CONSTRUIR FILTROS
    // ==========================================

    private record FiltroSql(
            String condiciones,
            MapSqlParameterSource parametros
    ) {
    }

    private FiltroSql filtrar(
            Long empresaId,
            Map<String, String> filtros
    ) {

        StringBuilder where = new StringBuilder(
                " WHERE e.empresa_id = :empresa "
        );

        MapSqlParameterSource p =
                new MapSqlParameterSource()
                        .addValue("empresa", empresaId);

        agregarFiltro(
                where, p, filtros,
                "tipoEgreso", "e.tipo_egreso"
        );

        agregarFiltro(
                where, p, filtros,
                "categoria", "e.categoria"
        );

        agregarFiltro(
                where, p, filtros,
                "estadoPago", "e.estado_pago"
        );

        agregarFiltro(
                where, p, filtros,
                "estado", "e.estado"
        );

        String proveedor = filtros.get("proveedorId");

        if (proveedor != null && !proveedor.isBlank()) {
            try {
                p.addValue(
                        "proveedorId",
                        Long.parseLong(proveedor)
                );
            } catch (NumberFormatException e) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Proveedor inválido."
                );
            }

            where.append(
                    " AND e.proveedor_id = :proveedorId "
            );
        }

        for (String campo : List.of(
                "fechaDesde",
                "fechaHasta"
        )) {

            String valor = filtros.get(campo);

            if (valor == null || valor.isBlank()) {
                continue;
            }

            try {
                p.addValue(
                        campo,
                        LocalDate.parse(valor)
                );
            } catch (Exception e) {
                throw error(
                        HttpStatus.BAD_REQUEST,
                        "Fecha de filtro inválida."
                );
            }

            where.append(
                    campo.equals("fechaDesde")
                            ? " AND e.fecha >= :fechaDesde "
                            : " AND e.fecha <= :fechaHasta "
            );
        }

        String buscar = filtros.get("buscar");

        if (buscar != null && !buscar.isBlank()) {

            String texto = buscar.trim()
                    .toLowerCase()
                    .replace("\\", "\\\\")
                    .replace("%", "\\%")
                    .replace("_", "\\_");

            p.addValue("buscar", "%" + texto + "%");

            where.append("""
                    AND (
                        LOWER(e.folio) LIKE :buscar ESCAPE '\\'
                        OR LOWER(COALESCE(p.nombre, ''))
                           LIKE :buscar ESCAPE '\\'
                        OR EXISTS (
                            SELECT 1
                            FROM detalles_egreso d
                            WHERE d.empresa_id = e.empresa_id
                              AND d.egreso_id = e.id
                              AND LOWER(d.concepto)
                                  LIKE :buscar ESCAPE '\\'
                        )
                    )
                    """);
        }

        return new FiltroSql(
                where.toString(),
                p
        );
    }

    private void agregarFiltro(
            StringBuilder where,
            MapSqlParameterSource p,
            Map<String, String> filtros,
            String nombre,
            String columna
    ) {

        String valor = filtros.get(nombre);

        if (valor != null && !valor.isBlank()) {
            where.append(
                    " AND " + columna + " = :" + nombre + " "
            );

            p.addValue(nombre, valor);
        }
    }

    // ==========================================
    // HISTORIAL PAGINADO
    // ==========================================

    @Transactional(readOnly = true)
    public Pagina listar(
            Jwt jwt,
            Map<String, String> filtros
    ) {

        Long empresaId = acceso(jwt).empresaId();

        FiltroSql filtro = filtrar(
                empresaId, filtros
        );

        int pagina = entero(
                filtros.get("page"), 0
        );

        int tamano = entero(
                filtros.get("size"), 20
        );

        if (
                pagina < 0
                        || tamano < 1
                        || tamano > 100
        ) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Paginación inválida."
            );
        }

        Long cantidad = jdbc.queryForObject(
                "SELECT COUNT(*) " +
                        ORIGEN +
                        filtro.condiciones(),
                filtro.parametros(),
                Long.class
        );

        long total = cantidad == null ? 0 : cantidad;

        long desplazamiento =
                (long) pagina * tamano;

        MapSqlParameterSource p =
                new MapSqlParameterSource(
                        filtro.parametros().getValues()
                )
                        .addValue("limite", tamano)
                        .addValue(
                                "desplazamiento",
                                desplazamiento
                        );

        List<Registro> registros = jdbc.query(
                CAMPOS + ORIGEN +
                        filtro.condiciones() +
                        """
                        ORDER BY e.fecha DESC, e.id DESC
                        LIMIT :limite
                        OFFSET :desplazamiento
                        """,
                p,
                this::mapear
        );

        int paginas = (int) Math.ceil(
                total / (double) tamano
        );

        return new Pagina(
                registros,
                pagina,
                tamano,
                total,
                paginas
        );
    }

    private int entero(
            String texto,
            int predeterminado
    ) {

        if (texto == null || texto.isBlank()) {
            return predeterminado;
        }

        try {
            return Integer.parseInt(texto);
        } catch (NumberFormatException e) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Parámetro de paginación inválido."
            );
        }
    }

    // ==========================================
    // RESUMEN FINANCIERO FILTRADO
    // ==========================================

    @Transactional(readOnly = true)
    public Resumen resumen(
            Jwt jwt,
            Map<String, String> filtros
    ) {
        return resumenInterno(
                acceso(jwt).empresaId(), filtros
        );
    }

    private Resumen resumenInterno(
            Long empresaId,
            Map<String, String> filtros
    ) {

        FiltroSql filtro = filtrar(
                empresaId, filtros
        );

        String sql = """
                SELECT
                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                             THEN e.total ELSE 0 END
                    ), 0) AS total,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                              AND e.estado_pago = 'PAGADO'
                             THEN e.total ELSE 0 END
                    ), 0) AS pagado,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                              AND e.estado_pago = 'PENDIENTE'
                             THEN e.total ELSE 0 END
                    ), 0) AS pendiente,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                              AND e.tipo_egreso = 'COMPRA'
                             THEN e.total ELSE 0 END
                    ), 0) AS compras,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                              AND e.tipo_egreso = 'GASTO_OPERATIVO'
                             THEN e.total ELSE 0 END
                    ), 0) AS operativos,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                             THEN e.subtotal ELSE 0 END
                    ), 0) AS subtotal,

                    COALESCE(SUM(
                        CASE WHEN e.estado = 'REGISTRADO'
                             THEN e.iva ELSE 0 END
                    ), 0) AS iva,

                    COUNT(*) AS cantidad
                """;

        return jdbc.queryForObject(
                sql + ORIGEN + filtro.condiciones(),
                filtro.parametros(),
                (rs, fila) -> new Resumen(
                        rs.getBigDecimal("total"),
                        rs.getBigDecimal("pagado"),
                        rs.getBigDecimal("pendiente"),
                        rs.getBigDecimal("compras"),
                        rs.getBigDecimal("operativos"),
                        rs.getBigDecimal("subtotal"),
                        rs.getBigDecimal("iva"),
                        rs.getLong("cantidad")
                )
        );
    }

    // ==========================================
    // DATOS PARA PDF
    // ==========================================

    @Transactional(readOnly = true)
    public Reporte reporte(
            Jwt jwt,
            Map<String, String> filtros
    ) {

        Long empresaId = acceso(jwt).empresaId();

        FiltroSql filtro = filtrar(
                empresaId, filtros
        );

        MapSqlParameterSource p =
                new MapSqlParameterSource(
                        filtro.parametros().getValues()
                );

        List<Registro> registros = jdbc.query(
                CAMPOS + ORIGEN +
                        filtro.condiciones() +
                        """
                        ORDER BY e.fecha DESC, e.id DESC
                        LIMIT 5001
                        """,
                p,
                this::mapear
        );

        if (registros.size() > 5000) {
            throw error(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "El reporte supera 5000 registros. Reduce el periodo."
            );
        }

        return new Reporte(
                registros,
                resumenInterno(empresaId, filtros)
        );
    }
}
