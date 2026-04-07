package com.hms.controller;

import com.hms.dto.ComplaintRequestDTO;
import com.hms.dto.ComplaintResponseDTO;
import com.hms.dto.ComplaintStatusUpdateDTO;
import com.hms.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    @PostMapping("/{studentId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ComplaintResponseDTO> createComplaint(
            @PathVariable Long studentId,
            @RequestPart("data") @Valid ComplaintRequestDTO request,
            @RequestPart(value = "attachment", required = false) MultipartFile attachment) {
        
        ComplaintResponseDTO response = complaintService.createComplaint(studentId, request, attachment);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<ComplaintResponseDTO>> getStudentComplaints(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(complaintService.getStudentComplaints(studentId));
    }

    @GetMapping("/warden/{wardenId}")
    @PreAuthorize("hasRole('WARDEN')")
    public ResponseEntity<List<ComplaintResponseDTO>> getWardenComplaints(
            @PathVariable Long wardenId) {
        return ResponseEntity.ok(complaintService.getWardenComplaints(wardenId));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<ComplaintResponseDTO>> getAdminComplaints() {
        return ResponseEntity.ok(complaintService.getAdminComplaints());
    }

    @PutMapping("/{complaintId}/status/{userId}")
    @PreAuthorize("hasAnyRole('STUDENT', 'WARDEN', 'ADMIN')")
    public ResponseEntity<ComplaintResponseDTO> updateComplaintStatus(
            @PathVariable Long complaintId,
            @PathVariable Long userId,
            @RequestBody @Valid ComplaintStatusUpdateDTO update) {
            
        return ResponseEntity.ok(complaintService.updateComplaintStatus(complaintId, userId, update));
    }

    @PutMapping("/{complaintId}/mark-read/{userId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<Void> markNoteRead(
            @PathVariable Long complaintId,
            @PathVariable Long userId) {
        complaintService.markComplaintNoteRead(complaintId, userId);
        return ResponseEntity.ok().build();
    }
}
