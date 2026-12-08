package com.eventhub.eventapp.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.Locale;

public record ModifyProfileRequestDTO(
        @Email
        @Size(min = 1, max = 255)
        @Schema(description = "Trimmed and lowercased. Must not be empty; omit or send null to leave unchanged.")
        String email,

        @Size(min = 3, max = 100)
        String username,

        @Size(max = 100)
        String name,

        @Size(max = 100)
        String surname,

        @Pattern(regexp = "^(\\+[1-9]\\d{7,14})?$")
        @Size(max = 30)
        @Schema(description = "International phone number. An empty string clears it; omit or send null to leave unchanged.")
        String phone,

        @Size(max = 512)
        String imgUrl,

        @Size(max = 1000)
        @Schema(description = "Public profile biography. Omit or send null to keep it unchanged; send an empty string to clear it.", maxLength = 1000)
        String aboutMe
) {
    public ModifyProfileRequestDTO {
        email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
        username = username == null ? null : username.strip();
        name = name == null ? null : name.strip();
        surname = surname == null ? null : surname.strip();
        phone = phone == null ? null : phone.strip();
    }
}
