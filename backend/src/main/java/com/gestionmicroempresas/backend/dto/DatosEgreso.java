
package com.gestionmicroempresas.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class DatosEgreso {

    private DatosEgreso() {
    }

    // =====================================
    // CONCEPTO ENVIADO DESDE EL FRONTEND
    // =====================================

    public record DetalleSolicitud(
            @NotBlank String tipoConcepto,
            String claveArticulo,

            @NotBlank
            @Size(max = 200)
            String concepto,

            @NotBlank
            @Size(max = 40)
            String unidadMedida,

            @NotNull
            @DecimalMin("0.001")
            BigDecimal cantidad,

            @NotNull
            @DecimalMin("0.01")
            BigDecimal precioUnitario,

            @NotNull
            @DecimalMin("0.00")
            @DecimalMax("1.00")
            BigDecimal tasaIva
    ) {
    }

    // =====================================
    // NUEVO EGRESO / EDICION
    // =====================================

    public record Solicitud(
            @NotBlank String tipoEgreso,
            @NotBlank String categoria,

            Long proveedorId,

            @NotNull LocalDate fecha,
            LocalDate fechaPago,
            LocalDate fechaVencimiento,

            @NotBlank String estadoPago,
            String metodoPago,

            boolean tieneFactura,
            String numeroFactura,
            String uuidFiscal,

            boolean esRecurrente,
            String periodicidad,

            @Size(max = 1000)
            String observaciones,

            @NotEmpty
            @Size(max = 100)
            List<@Valid DetalleSolicitud> detalles
    ) {
    }

    // =====================================
    // DETALLE CALCULADO POR EL BACKEND
    // =====================================

    public record DetalleRespuesta(
            Long id,
            String tipoConcepto,
            String claveArticulo,
            String concepto,
            String unidadMedida,

            BigDecimal cantidad,
            BigDecimal precioUnitario,
            BigDecimal tasaIva,

            BigDecimal subtotal,
            BigDecimal iva,
            BigDecimal total
    ) {
    }

    // =====================================
    // FILA DEL HISTORIAL
    // =====================================

    public record Registro(
            Long id,
            String folio,

            String tipoEgreso,
            String categoria,

            Long proveedorId,
            String proveedorNombre,

            LocalDate fecha,
            LocalDate fechaPago,
            LocalDate fechaVencimiento,

            BigDecimal subtotal,
            BigDecimal iva,
            BigDecimal total,

            String estadoPago,
            String metodoPago,

            boolean tieneFactura,
            String numeroFactura,
            String uuidFiscal,

            boolean esRecurrente,
            String periodicidad,

            String observaciones,
            String estado,
            String estadoIntegracionInventario,

            String creadoEn
    ) {
    }

    public record Consulta(
            Registro egreso,
            List<DetalleRespuesta> detalles
    ) {
    }

    public record Pagina(
            List<Registro> content,
            int number,
            int size,
            long totalElements,
            int totalPages
    ) {
    }

    // =====================================
    // TARJETAS DE RESUMEN
    // =====================================

    public record Resumen(
            BigDecimal total,
            BigDecimal pagado,
            BigDecimal pendiente,
            BigDecimal compras,
            BigDecimal operativos,
            BigDecimal subtotal,
            BigDecimal iva,
            long cantidadRegistros
    ) {
    }

    // =====================================
    // EXPORTACION PDF
    // =====================================

    public record Reporte(
            List<Registro> registros,
            Resumen resumen
    ) {
    }
}
