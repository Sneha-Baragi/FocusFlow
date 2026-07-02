# FocusFlow: Remote Proctoring System - Software Requirements Specification (SRS)

## 1. Introduction
FocusFlow is a comprehensive remote proctoring and student monitoring system designed to ensure the integrity of online exams. It utilizes a dual-camera setup (laptop webcam + mobile phone) to provide a 360-degree view of the student's environment, coupled with AI-driven analysis for face detection, object detection, and behavioral anomalies.

## 2. User Roles
### 2.1 Student
- Authentic user taking an exam or study session.
- Capabilities: Login, Dashboard access, Session initiation (Exam, Pomodoro, MCQ), Environment Scan, Real-time monitoring feedback.

### 2.2 Teacher/Proctor
- Administrator monitoring active sessions.
- Capabilities: Login, Dashboard access, Real-time student grid view, Detailed student view (video/logs), Incident review, Report export.

## 3. functional Requirements

### 3.1 Authentication
- **REQ-AUTH-01**: System shall use JWT for secure stateless authentication.
- **REQ-AUTH-02**: Passwords must be hashed (bcrypt) before storage.

### 3.2 Exam Session (High Security)
- **REQ-EXAM-01 (360 Scan)**: Before exam start, student must perform a room scan using the secondary camera.
- **REQ-EXAM-02 (Dual Camera)**: System must stream both laptop and mobile camera feeds to the server/teacher.
- **REQ-EXAM-03 (Phone Lock)**: System shall attempt to lock the mobile device via the Companion App or detect if the app is backgrounded (violation).
- **REQ-EXAM-04 (Face Detection)**: System shall detect the presence of the student's face continuously. Absence > 10s flags a violation.
- **REQ-EXAM-05 (Object Detection)**: System shall detect prohibited objects (phones, tablets, people) in the frame.

### 3.3 Pomodoro Session (Productivity)
- **REQ-POM-01**: Standard timer (25/5 min).
- **REQ-POM-02**: Pause timer if user leaves the frame (Face Detection).

### 3.4 MCQ/Coding Session
- **REQ-MCQ-01**: Support for coding syntax highlighting and compilation (mock/real).
- **REQ-MCQ-02**: Log tab switches and clipboard events (Ctrl+C/V).
- **REQ-MCQ-03**: Detect "Laptop Flip" via 180-degree rotation visualization if hardware sensors unavailable.

### 3.5 Teacher Dashboard
- **REQ-DASH-01**: Live grid view of all active students with status indicators (Green/Yellow/Red).
- **REQ-DASH-02**: Real-time event log stream (Socket.io).
- **REQ-DASH-03**: Ability to terminate a student's session.

## 4. Non-Functional Requirements
- **Performance**: UI latency < 200ms. Face detection inference < 100ms per frame.
- **Scalability**: Support horizontal scaling of backend nodes (stateless API).
- **Reliability**: Graceful degradation if WebRTC fails (fallback to snapshot uploads).
- **Privacy**: No raw clipboard text stored (only hashes). Video data encrypted in transit (TLS) and at rest.

## 5. System Architecture
### 5.1 Components
1.  **Client (React)**: Main exam interface, WebRTC publisher, TF.js inference.
2.  **Mobile (Expo/RN)**: Secondary camera source, sensor data, lock screen enforcement.
3.  **Backend (Node/Express)**: API server, Signaling (Socket.io), Event Aggregator, Database Interface.
4.  **Database (MongoDB)**: Stores logs, session metadata, user profiles.
5.  **AI Service (Python/Flask - Optional)**: Server-side heavy inference (YOLOv8) if client devices are too weak.

### 5.2 Data Flow
`[Camera] -> [Client/Mobile] --(WebRTC)--> [Teacher]`
`[Client/Mobile] --(Events/Logs)--> [Backend] -> [DB]`
`[Client] --(Inference)--> [Face/Object Events]`

## 6. API Specification & Schema
(See API.yaml for implementation details)
