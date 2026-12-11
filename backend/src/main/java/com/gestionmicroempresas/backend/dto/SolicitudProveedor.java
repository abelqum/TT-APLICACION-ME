
package com.gestionmicroempresas.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SolicitudProveedor(

        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 200)
        String nombre,

        @Pattern(
                regexp = "^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$",
                message = "El RFC no tiene un formato válido."
        )
        String rfc,

        @Email(message = "El correo no es válido.")
        @Size(max = 200)
        String correo,

        @Size(max = 30)
        String telefono

) {
}
