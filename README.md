# Hostel Management System - Backend

Complete Spring Boot backend for Hostel Management System with MySQL database.

## Technology Stack

- Java 17
- Spring Boot 3.2.0
- Spring Data JPA
- Spring Security
- MySQL 8.0
- Maven

## Project Structure

```
src/main/java/com/hms/
├── controller/          # REST API Controllers
├── service/            # Business Logic Layer
│   └── impl/          # Service Implementations
├── repository/         # Data Access Layer
├── entity/            # JPA Entities
├── dto/               # Data Transfer Objects
├── config/            # Configuration Classes
├── security/          # Security Configuration
├── exception/         # Exception Handling
└── util/              # Utility Classes
```

## Database Configuration

The application connects to an existing MySQL database:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/hostel_management
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
spring.jpa.hibernate.ddl-auto=none
```

**Important:** The backend uses the existing database schema and does NOT create tables. Run `full_schema.sql` first.

## Setup Instructions

### Prerequisites

1. Java 17 or higher
2. Maven 3.6+
3. MySQL database (already configured at 10.136.153.47:3306)

### Build and Run

1. Navigate to the backend directory:
```bash
cd backend
```

2. Build the project:
```bash
mvn clean install
```

3. Run the application:
```bash
mvn spring-boot:run
```

The server will start on `http://localhost:8080`

### Alternative: Run JAR

```bash
mvn clean package
java -jar target/hostel-management-system-1.0.0.jar
```

## API Endpoints

### Authentication

#### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Login successful",
  "data": {
    "userId": 1,
    "username": "admin",
    "role": "ADMIN"
  }
}
```

### Student Registration

#### Register Student
```
POST /api/students/register
Content-Type: multipart/form-data

Form Data:
- fullName: "John Doe"
- username: "john_doe"
- email: "john@example.com"
- phone: "+919876543210"
- gender: "MALE"
- password: "password123"
- university: "JNTU Hyderabad"
- course: "B.Tech"
- address: "Hyderabad, Telangana"
- idProof: [file]

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Student registered successfully",
  "data": {
    "studentId": 1,
    "fullName": "John Doe",
    ...
  }
}
```

### Warden Application

#### Submit Warden Application
```
POST /api/warden/apply
Content-Type: multipart/form-data

Form Data:
- fullName: "Rajesh Kumar"
- username: "rajesh_warden"
- email: "rajesh@example.com"
- phone: "+919876543210"
- gender: "MALE"
- age: 35
- password: "password123"
- qualification: "POST_GRADUATE"
- experienceYears: 5
- address: "Hyderabad, Telangana"
- motivation: "Passionate about student welfare"
- termsAccepted: true
- idProof: [file]

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Application submitted successfully",
  "data": {
    "applicationId": 1,
    "status": "PENDING",
    ...
  }
}
```

### Admin APIs

#### Get Pending Warden Applications
```
GET /api/admin/warden-applications

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Applications fetched successfully",
  "data": [
    {
      "applicationId": 1,
      "fullName": "Rajesh Kumar",
      "status": "PENDING",
      ...
    }
  ]
}
```

#### Approve Warden Application
```
POST /api/admin/approve-warden/{applicationId}?adminId=1

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Warden application approved",
  "data": {
    "applicationId": 1,
    "status": "APPROVED",
    ...
  }
}
```

#### Reject Warden Application
```
POST /api/admin/reject-warden/{applicationId}?adminId=1

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Warden application rejected",
  "data": {
    "applicationId": 1,
    "status": "REJECTED",
    ...
  }
}
```

#### Assign Warden to Block
```
POST /api/admin/assign-warden
Content-Type: application/json

{
  "wardenId": 1,
  "blockId": 1
}

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Warden assigned to block successfully",
  "data": {
    "assignmentId": 1,
    ...
  }
}
```

### Room APIs

#### Get Rooms by Block
```
GET /api/rooms/block/{blockId}

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Rooms fetched successfully",
  "data": [
    {
      "roomId": 1,
      "roomNumber": "101",
      "capacity": 2,
      "currentOccupancy": 1
    }
  ]
}
```

#### Get Room Availability
```
GET /api/rooms/availability

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Room availability fetched successfully",
  "data": [
    {
      "roomNumber": "101",
      "capacity": 2,
      "occupied": 1,
      "available": 1
    }
  ]
}
```

### Warden APIs

#### Get Students Waiting for Room
```
GET /api/warden/students-waiting

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Students fetched successfully",
  "data": [
    {
      "studentId": 1,
      "fullName": "John Doe",
      "gender": "MALE",
      ...
    }
  ]
}
```

#### Allocate Room
```
POST /api/warden/allocate-room
Content-Type: application/json

{
  "studentId": 1,
  "roomId": 1,
  "wardenId": 1
}

Response:
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 200,
  "message": "Room allocated successfully",
  "data": {
    "allocationId": 1,
    "startDate": "2026-03-08",
    ...
  }
}
```

## File Upload

Files are stored in the `uploads/` directory:
- Student ID proofs: `uploads/students/`
- Warden ID proofs: `uploads/wardens/`

Maximum file size: 5MB

## Validation Rules

### Student Registration
- Username: 3-50 characters, unique
- Email: Valid email format, unique
- Phone: 10-15 digits
- Password: Minimum 8 characters
- Gender: MALE or FEMALE

### Warden Application
- Username: 3-50 characters, unique
- Email: Valid email format, unique
- Phone: 10-15 digits
- Age: 21-65 years
- Password: Minimum 8 characters
- Gender: MALE or FEMALE
- Terms must be accepted

### Room Allocation
- Student must not have active room allocation
- Room must not exceed capacity
- Student gender must match block type
- Warden must be assigned to the block

## Business Rules

### Block-Warden Assignment
- Maximum 3 wardens per block
- Male wardens → Boys blocks only
- Female wardens → Girls blocks only

### Room Allocation
- One active room per student
- Room capacity enforced by database triggers
- Gender-based block assignment

## Error Handling

All errors return structured responses:

```json
{
  "timestamp": "2026-03-08T10:30:00",
  "status": 400,
  "message": "Error description",
  "data": null
}
```

HTTP Status Codes:
- 200: Success
- 400: Bad Request (validation errors, business rule violations)
- 404: Resource Not Found
- 500: Internal Server Error

## Logging

Application logs include:
- Student registration events
- Warden application submissions
- Warden approval/rejection
- Room allocation events
- Authentication attempts

Logs are output to console with timestamp and log level.

## Security

- Passwords hashed using BCrypt
- CORS enabled for frontend integration
- Role-based access control (to be enhanced)
- SQL injection prevention via JPA

## Default Admin Credentials

```
Username: admin
Password: admin123
```

## Testing with Frontend

The backend is configured to accept requests from:
- http://localhost:3000
- http://127.0.0.1:5500
- Any origin (for development)

Update CORS configuration in `SecurityConfig.java` for production.

## Database Schema

The backend expects the following tables to exist:
- USER
- STUDENT
- WARDEN_APPLICATION
- WARDEN
- BLOCKS
- BLOCK_WARDEN
- ROOM
- ROOM_ALLOCATION

Refer to the database schema documentation for complete table structures.

## Troubleshooting

### Connection Issues
- Verify MySQL server is running on localhost:3306
- Check credentials in `application.properties`
- Ensure database `hostel_management` exists and schema has been imported

### File Upload Issues
- Ensure `uploads/` directory has write permissions
- Check file size (max 5MB)
- Verify file format (JPG, PNG, PDF)

### Build Issues
- Ensure Java 17 is installed: `java -version`
- Ensure Maven is installed: `mvn -version`
- Clear Maven cache: `mvn clean`

## Next Steps

1. Enhance security with JWT authentication
2. Add role-based authorization
3. Implement additional features (payments, attendance, complaints)
4. Add unit and integration tests
5. Configure production database settings
6. Set up logging to file
7. Add API documentation (Swagger/OpenAPI)

## Support

For issues or questions, refer to the project documentation or contact the development team.
