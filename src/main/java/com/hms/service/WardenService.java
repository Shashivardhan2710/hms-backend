package com.hms.service;

import com.hms.dto.WardenApplicationRequest;
import com.hms.dto.WardenWithBlockDTO;
import com.hms.entity.WardenApplication;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;

public interface WardenService {
    WardenApplication submitApplication(WardenApplicationRequest request, MultipartFile idProof, MultipartFile passportPhoto);

    List<WardenApplication> getAllApplications();

    WardenApplication approveApplication(Long applicationId, Long adminId);

    WardenApplication rejectApplication(Long applicationId, Long adminId);

    List<com.hms.entity.Warden> getAllWardens();
    
    List<WardenWithBlockDTO> getAllWardensWithBlocks();
    
    Map<String, Object> getWardenAssignedBlock(Long userId);
    
    List<com.hms.dto.RoomChangeRequestDto> getRoomChangeRequestsForWarden(Long userId);
    
    com.hms.dto.RoomChangeRequestDto approveRoomChangeRequest(Long requestId, Long wardenUserId);
    
    com.hms.dto.RoomChangeRequestDto rejectRoomChangeRequest(Long requestId, Long wardenUserId, String reason);

    java.util.List<com.hms.dto.StudentLimitedProfileDTO> getStudentsInWardenBlock(Long userId);

    void deactivateWarden(Long wardenId);
}
