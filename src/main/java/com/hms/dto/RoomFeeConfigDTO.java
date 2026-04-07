package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomFeeConfigDTO {
    private Long configId;
    private Integer capacity;
    private String sharingType;
    private BigDecimal monthlyFee;
    private BigDecimal dailyFee;
}
