package com.hms.service;

import com.hms.dto.ComplaintRequestDTO;
import com.hms.dto.ComplaintResponseDTO;
import com.hms.dto.ComplaintStatusUpdateDTO;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ComplaintService {
    
    // Core Endpoints
    ComplaintResponseDTO createComplaint(Long studentId, ComplaintRequestDTO request, MultipartFile attachment);
    
    // Scoped Data Fetching
    List<ComplaintResponseDTO> getStudentComplaints(Long studentId);
    List<ComplaintResponseDTO> getWardenComplaints(Long wardenId);
    List<ComplaintResponseDTO> getAdminComplaints();
    
    // The "God" update method handling Escalations, Delays, and Resolutions using the Status Enums
    ComplaintResponseDTO updateComplaintStatus(Long complaintId, Long userId, ComplaintStatusUpdateDTO update);
    
    // Cron Jobs
    void escalateOldComplaints();
    void cleanupOldAttachments();

    // Mark complaint note as read by student
    void markComplaintNoteRead(Long complaintId, Long userId);
}
