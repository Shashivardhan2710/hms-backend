package com.hms.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AttendanceOverrideRequest {

    @NotBlank(message = "Status is required")
    private String status;  // PRESENT or ABSENT

    @NotBlank(message = "Reason is required")
    private String reason;
}
