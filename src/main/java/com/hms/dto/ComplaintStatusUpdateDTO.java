package com.hms.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;

@Data
public class ComplaintStatusUpdateDTO {
    
    @NotNull(message = "Status cannot be null")
    private String status;
    
    // Poly-morphic note field depending on context (Delay Reason, Action Taken, Admin Note)
    @Size(max = 500, message = "Note cannot exceed 500 characters")
    private String note;
    
    // Required to prevent Warden collision
    @NotNull(message = "Concurrency version is missing. Please refresh the page.")
    private Integer version;
    
    // ETA updates from Admin/Warden
    private LocalDate expectedResolutionDate;
    
    // Used by Warden for malicious mislabeling correction
    private String category;
}
