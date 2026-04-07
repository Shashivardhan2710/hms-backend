package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ROOM_FEE_CONFIG")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomFeeConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "config_id")
    private Long configId;

    @Column(name = "capacity", nullable = false, unique = true)
    private Integer capacity;

    @Column(name = "sharing_type", nullable = false, length = 20)
    private String sharingType;

    @Column(name = "monthly_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal monthlyFee;

    // daily_fee is GENERATED in DB, so insertable=false, updatable=false
    @Column(name = "daily_fee", insertable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal dailyFee;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
