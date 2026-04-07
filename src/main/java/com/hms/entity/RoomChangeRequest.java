package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "ROOM_CHANGE_REQUESTS")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomChangeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "student_id", nullable = false)
    @org.hibernate.annotations.OnDelete(action = org.hibernate.annotations.OnDeleteAction.CASCADE)
    private Student student;

    @ManyToOne
    @JoinColumn(name = "current_room_id", nullable = false)
    private Room currentRoom;

    @ManyToOne
    @JoinColumn(name = "requested_room_id", nullable = false)
    private Room requestedRoom;

    @Column(name = "reason", columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private RoomChangeStatus status = RoomChangeStatus.PENDING;

    @Column(name = "request_date", nullable = false, updatable = false)
    private LocalDateTime requestDate;

    @Column(name = "resolved_date")
    private LocalDateTime resolvedDate;

    @ManyToOne
    @JoinColumn(name = "resolved_by")
    private Warden resolvedBy;

    @PrePersist
    protected void onCreate() {
        requestDate = LocalDateTime.now();
    }
}
