// Backend API Configuration
const API_CONFIG = {
    // Always point to Spring Boot on port 8080 regardless of how the page is served
    BASE_URL: (() => {
        const host = window.location.hostname;
        const port = window.location.port;
        // Standard HTTPS/HTTP ports (ngrok, deployed) — no port needed
        if (!port || port === '80' || port === '443') {
            return `${window.location.protocol}//${host}/api`;
        }
        // Any other port (Live Server :5500, direct file, etc.) — always use :8080
        return `${window.location.protocol}//${host}:8080/api`;
    })(),
    ENDPOINTS: {
        // Auth
        LOGIN: '/auth/login',
        
        // Student
        STUDENT_REGISTER: '/students/register',
        STUDENT_PROFILE: '/students/profile',
        STUDENT_UPDATE_USERNAME: '/students/update-username',
        STUDENT_UPDATE_PASSWORD: '/students/update-password',
        STUDENT_UPLOAD_PHOTO: '/students/upload-photo',    // POST /{userId}
        
        // Warden
        WARDEN_APPLY: '/warden/apply',
        WARDEN_STUDENTS_WAITING: '/warden/students-waiting',
        WARDEN_ALLOCATE_ROOM: '/warden/allocate-room',
        WARDEN_ASSIGNED_BLOCK: '/warden/assigned-block',
        WARDEN_STUDENT_PROFILE: '/warden/students', // + /{studentId}/profile
        WARDEN_BLOCK_STUDENTS: '/warden/block-students', // + /{userId}
        
        // Admin
        ADMIN_WARDEN_APPLICATIONS: '/admin/warden-applications',
        ADMIN_APPROVE_WARDEN: '/admin/approve-warden',
        ADMIN_REJECT_WARDEN: '/admin/reject-warden',
        ADMIN_ASSIGN_WARDEN: '/admin/assign-warden',
        ADMIN_WARDENS: '/admin/wardens',
        ADMIN_BLOCKS_STATS: '/admin/blocks-stats',
        ADMIN_DASHBOARD_STATS: '/admin/dashboard-stats',
        ADMIN_AVAILABLE_ROOMS: '/admin/available-rooms',
        ADMIN_ROOM_STUDENTS: '/admin/rooms/', // + roomId + /students
        BLOCKS_BY_GENDER: '/admin/blocks',
        ADMIN_ADD_ROOM: '/admin/blocks', // + /blockId/rooms
        ADMIN_DELETE_ROOM: '/admin/rooms', // + /roomId
        ADMIN_STUDENTS: '/admin/students',          // GET all, DELETE /{studentId}
        ADMIN_STUDENTS_PENDING: '/admin/students/pending', // GET pending approvals
        ADMIN_STUDENT_APPROVE: '/admin/students',   // POST /{studentId}/approve
        ADMIN_WARDEN_DEACTIVATE: '/admin/wardens',  // POST /{wardenId}/deactivate
        ADMIN_STUDENT_MARK_SEEN: '/admin/students', // POST /{studentId}/mark-seen
        ADMIN_STUDENT_FULL_PROFILE: '/admin/students', // GET /{studentId}/full-profile
        ADMIN_BLOCK_STUDENTS: '/admin/blocks',         // GET /{blockId}/students
        
        // Room Change
        STUDENT_VACANT_ROOMS: '/students/vacant-rooms',
        STUDENT_ROOM_CHANGE_REQUESTS: '/students/room-change-requests',
        WARDEN_ROOM_CHANGE_REQUESTS: '/warden/room-change-requests',
        
        // Rooms
        ROOMS_BY_BLOCK: '/rooms/block',
        ROOMS_AVAILABILITY: '/rooms/availability',

        // Fee Config
        FEE_CONFIG: '/fee-config',                          // + /{capacity}

        // Payments (Student)
        PAYMENT_SUBMIT: '/payments/submit',                 // + /{userId}
        PAYMENT_HISTORY: '/payments/history',               // + /{userId}

        // Payments (Admin)
        ADMIN_PAYMENTS_PENDING: '/admin/payments/pending',
        ADMIN_PAYMENTS_ALL: '/admin/payments/all',
        ADMIN_PAYMENT_REVIEW: '/admin/payments/review',     // + /{paymentId}?adminUserId=

        // Complaints
        COMPLAINTS_CREATE: '/complaints',                   // + /{studentId}
        COMPLAINTS_STUDENT: '/complaints/student',          // + /{studentId}
        COMPLAINTS_WARDEN: '/complaints/warden',            // + /{wardenId}
        COMPLAINTS_ADMIN: '/complaints/admin',
        COMPLAINTS_UPDATE_STATUS: '/complaints',            // + /{complaintId}/status/{userId}
        COMPLAINTS_MARK_READ: '/complaints',                // + /{complaintId}/mark-read/{userId}

        // Notifications
        NOTIFICATIONS: '/notifications',                    // + /{userId}
        NOTIFICATIONS_COUNT: '/notifications/count',        // + /{userId}
        NOTIFICATIONS_READ: '/notifications/read',          // + /{id}
        NOTIFICATIONS_SEND: '/notifications/send',

        // Notice Board
        NOTICES_PUBLIC: '/notices',
        ADMIN_NOTICES: '/admin/notices',
        ADMIN_NOTICE_TOGGLE: '/admin/notices',  // + /{id}/toggle?adminUserId=

        // Attendance
        ATTENDANCE_MARK: '/attendance/mark',         // + /{userId}
        ATTENDANCE_SUMMARY: '/attendance/summary',   // + /{userId}
        ATTENDANCE_MY: '/attendance/my',             // + /{userId}
        ATTENDANCE_REPORT: '/attendance/report',     // + ?userId=&role=&roomNumber=&name=&dateFrom=&dateTo=
        ATTENDANCE_OVERRIDE: '/attendance/override'  // + /{studentId}/{date}?wardenUserId=
    }
};

// API Helper Function
async function apiCall(endpoint, method = 'GET', data = null, isFormData = false) {
    const url = `${API_CONFIG.BASE_URL}${endpoint}`;
    
    const options = {
        method: method,
        headers: {}
    };
    
    if (data) {
        if (isFormData) {
            options.body = data; // FormData sets its own Content-Type
        } else {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(data);
        }
    }
    
    try {
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'API request failed');
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}
