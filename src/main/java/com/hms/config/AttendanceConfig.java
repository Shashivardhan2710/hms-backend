package com.hms.config;

import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
@Getter
public class AttendanceConfig {

    @Value("${attendance.allowed-ip-prefix}")
    private String allowedIpPrefix;

    @Value("${attendance.hostel-lat}")
    private double hostelLat;

    @Value("${attendance.hostel-lng}")
    private double hostelLng;

    @Value("${attendance.radius-meters}")
    private double radiusMeters;

    @Value("${attendance.window-start}")
    private int windowStart;   // 22 = 10 PM

    @Value("${attendance.window-end}")
    private int windowEnd;     // 23 = 11 PM

    /**
     * Check if the client IP is on the allowed network.
     */
    public boolean isIpAllowed(String clientIp) {
        if (clientIp == null) return false;
        // Handle X-Forwarded-For header (proxy/load balancer)
        String ip = clientIp.contains(",") ? clientIp.split(",")[0].trim() : clientIp;
        return ip.startsWith(allowedIpPrefix);
    }

    /**
     * Calculate distance in meters between two GPS coordinates using Haversine formula.
     */
    public double calculateDistance(double lat1, double lng1, double lat2, double lng2) {
        final int EARTH_RADIUS = 6371000; // meters
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS * c;
    }

    /**
     * Check if student is within the allowed radius of the hostel.
     */
    public boolean isLocationAllowed(double studentLat, double studentLng) {
        double distance = calculateDistance(hostelLat, hostelLng, studentLat, studentLng);
        return distance <= radiusMeters;
    }

    /**
     * Check if current time is within the attendance window (10 PM - 11 PM).
     */
    public boolean isWithinAttendanceWindow() {
        int currentHour = java.time.LocalTime.now().getHour();
        return currentHour >= windowStart && currentHour < windowEnd;
    }
}
