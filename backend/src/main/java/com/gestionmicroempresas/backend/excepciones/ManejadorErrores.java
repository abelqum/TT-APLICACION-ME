package com.gestionmicroempresas.backend.excepciones;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@RestControllerAdvice
public class ManejadorErrores {

    private static final Logger REGISTRO =
            LoggerFactory.getLogger(ManejadorErrores.class);

    public record RespuestaError(
            int estado,
            String mensaje,
            Instant fechaHora
    ) {
    }

    private ResponseEntity<RespuestaError> construir(
            HttpStatusCode estado,
            String mensaje
    ) {
        return ResponseEntity
                .status(estado)
                .body(new RespuestaError(
                        estado.value(),
                        mensaje,
                        Instant.now()
                ));
    }

    // Errores de validacion de los formularios.

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<RespuestaError> manejarValidacion(
            MethodArgumentNotValidException excepcion
    ) {

        String mensaje = excepcion.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Los datos enviados no son válidos.");

        return construir(HttpStatus.BAD_REQUEST, mensaje);
    }

    // Cuerpo de solicitud con formato incorrecto o valores no reconocidos.

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<RespuestaError> manejarFormatoInvalido(
            HttpMessageNotReadableException excepcion
    ) {

        return construir(
                HttpStatus.BAD_REQUEST,
                "El formato de los datos enviados no es válido."
        );
    }

    // Errores HTTP lanzados desde los servicios.

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<RespuestaError> manejarEstadoHttp(
            ResponseStatusException excepcion
    ) {

        String mensaje = excepcion.getReason() != null
                ? excepcion.getReason()
                : "No se pudo procesar la solicitud.";

        return construir(excepcion.getStatusCode(), mensaje);
    }

    // Correo registrado previamente.

    @ExceptionHandler(CorreoYaRegistradoExcepcion.class)
    public ResponseEntity<RespuestaError> manejarCorreoDuplicado(
            CorreoYaRegistradoExcepcion excepcion
    ) {

        return construir(
                HttpStatus.CONFLICT,
                excepcion.getMessage()
        );
    }

    // Errores de reglas de negocio.

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<RespuestaError> manejarArgumentoInvalido(
            IllegalArgumentException excepcion
    ) {

        return construir(
                HttpStatus.BAD_REQUEST,
                excepcion.getMessage()
        );
    }

    // Conflictos de restricciones en PostgreSQL.

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<RespuestaError> manejarIntegridad(
            DataIntegrityViolationException excepcion
    ) {

        return construir(
                HttpStatus.CONFLICT,
                "No se pudo completar el registro por un conflicto de datos."
        );
    }

    // Credenciales incorrectas o cuenta no disponible.

    @ExceptionHandler(CredencialesInvalidasExcepcion.class)
    public ResponseEntity<RespuestaError> manejarCredencialesInvalidas(
            CredencialesInvalidasExcepcion excepcion
    ) {

        return construir(
                HttpStatus.UNAUTHORIZED,
                excepcion.getMessage()
        );
    }

    // Permisos insuficientes.

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<RespuestaError> manejarAccesoDenegado(
            AccessDeniedException excepcion
    ) {

        String mensaje = excepcion.getMessage() != null
                ? excepcion.getMessage()
                : "No tienes permiso para realizar esta operación.";

        return construir(HttpStatus.FORBIDDEN, mensaje);
    }

    // Respaldo para errores internos no previstos.

    @ExceptionHandler(Exception.class)
    public ResponseEntity<RespuestaError> manejarErrorInesperado(
            Exception excepcion
    ) {

        REGISTRO.error(
                "Error interno no controlado en el servidor",
                excepcion
        );

        return construir(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error interno en el servidor."
        );
    }
}
