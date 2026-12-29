package com.gestionmicroempresas.backend.servicios;

import com.gestionmicroempresas.backend.dto.SolicitudDetalleIngreso;
import com.gestionmicroempresas.backend.entidades.TipoConceptoIngreso;

import java.math.BigDecimal;
import java.util.Map;

public final class CatalogoProductosTT1 {

    private CatalogoProductosTT1() {
    }

    private record Producto(
            String nombre,
            String unidad,
            BigDecimal precio,
            BigDecimal iva
    ) {
    }

    private static final BigDecimal IVA_16 = new BigDecimal("0.16");

    private static final Map<String, Producto> CATALOGO = Map.ofEntries(
            // Catálogo sincronizado con el prototipo de Inventario (datosPruebaTT1.js)
            Map.entry("BOM-501", new Producto(
                    "Bomba neumática para aceite 5:1",
                    "PIEZA",
                    new BigDecimal("4890.00"),
                    IVA_16
            )),
            Map.entry("MAN-015", new Producto(
                    "Manguera hidráulica alta presión 1/2 pulg.",
                    "PIEZA",
                    new BigDecimal("1350.00"),
                    IVA_16
            )),
            Map.entry("COP-024", new Producto(
                    "Cople rápido de acero galvanizado",
                    "PIEZA",
                    new BigDecimal("125.00"),
                    IVA_16
            )),
            Map.entry("PIS-310", new Producto(
                    "Pistola despachadora digital con medidor",
                    "PIEZA",
                    new BigDecimal("3950.00"),
                    IVA_16
            )),
            Map.entry("SEL-090", new Producto(
                    "Juego de empaques y sellos Viton",
                    "JUEGO",
                    new BigDecimal("360.00"),
                    IVA_16
            )),
            Map.entry("VAL-880", new Producto(
                    "Válvula reguladora de presión con manómetro (Nuevo)",
                    "PIEZA",
                    new BigDecimal("680.00"),
                    IVA_16
            )),
            Map.entry("KIT-LUB-01", new Producto(
                    "Kit completo de despacho de aceite para taller",
                    "KIT",
                    new BigDecimal("9990.00"),
                    IVA_16
            )),

            // Artículos base anteriores (compatibilidad con ingresos ya guardados)
            Map.entry("MAR-001", new Producto(
                    "Martillo",
                    "PIEZA",
                    new BigDecimal("50.00"),
                    IVA_16
            )),
            Map.entry("ESC-001", new Producto(
                    "Escoba",
                    "PIEZA",
                    new BigDecimal("80.00"),
                    IVA_16
            )),
            Map.entry("CLA-001", new Producto(
                    "Caja de clavos",
                    "CAJA",
                    new BigDecimal("20.00"),
                    IVA_16
            ))
    );

    public static void validarProducto(
            SolicitudDetalleIngreso detalle
    ) {

        if (detalle.tipoConcepto()
                != TipoConceptoIngreso.PRODUCTO) {
            return;
        }

        String clave = detalle.claveArticulo();

        Producto producto = clave == null
                ? null
                : CATALOGO.get(clave);

        if (
                producto == null
                        || !producto.nombre().equals(
                        detalle.concepto().trim()
                )
                        || !producto.unidad().equals(
                        detalle.unidadMedida().trim()
                )
                        || producto.precio().compareTo(
                        detalle.precioUnitario()
                ) != 0
                        || producto.iva().compareTo(
                        detalle.tasaIva()
                ) != 0
        ) {

            throw new IllegalArgumentException(
                    "El producto o su precio no coincide " +
                            "con el catálogo de demostración TT1."
            );
        }
    }
}
