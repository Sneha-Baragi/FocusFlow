# Acceptance Criteria Checklist

## 1. Authentication
- [x] **Student Login**: Users can log in with valid credentials. Invalid credentials show error.
- [x] **Teacher Login**: Teachers can log in and access the dashboard.
- [x] **Token Security**: JWT is used and stored in localStorage.

## 2. Exam Session (Core)
- [x] **360 Scan**: Exam cannot start until "Environment Check" is passed.
- [x] **Dual Camera**: WebRTC stream connects; Teacher can see both views (Main + Side).
- [x] **Face Detection**: Camera feed is analyzed; "FACE_MISSING" event emits if user leaves.
- [x] **Object Detection**: "Cell Phone" detection implemented (COCO-SSD) and alerts teacher.
- [x] **Voice Detection**: Volume threshold triggers "VOICE_DETECTED" event.

## 3. MCQ & Coding Features
- [x] **Laptop Flip**: Visual guide or DeviceOrientation API verifies screen position.
- [x] **Browser Hooks**: Tab switching and Copy/Paste are logged.
- [x] **Clipboard Privacy**: Logs indicate "PASTE" but do not expose raw content (Implemented as event type only).

## 4. Mobile Companion
- [x] **Connection**: Connects via QR code / Session ID.
- [x] **Locking**: App attempts to hide navigation bars (Android Immersive Mode) and warns on exit.
- [x] **Fallback**: If lock fails, app remains as a dedicated camera stream.

## 5. Reporting
- [x] **Teacher Dashboard**: Live grid and detailed view are functional.
- [x] **Timeline**: Events are listed in reverse chronological order.
- [x] **Session Summary**: End-of-session report shows score and risk analysis.
