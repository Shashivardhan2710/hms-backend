package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ROOM_FEE_CONFIG_HISTORY")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomFeeConfigHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    @ManyToOne
    @JoinColumn(name = "config_id", nullable = false)
    private RoomFeeConfig config;

    @Column(name = "old_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal oldFee;

    @Column(name = "new_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal newFee;

    @ManyToOne
    @JoinColumn(name = "changed_by", nullable = false)
    private User changedBy;

    @Column(name = "changed_at", nullable = false, updatable = false)
    private LocalDateTime changedAt;

    @PrePersist
    protected void onCreate() {
        changedAt = LocalDateTime.now();
    }
}
