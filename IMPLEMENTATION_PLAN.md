### Implementation Plan - Final "Fix & Finish"

1.  **Object Detection (Cell Phone)**:
    *   **File**: `client/src/monitoring/WebcamMonitor.jsx`
    *   **Action**: Un-comment/Add `coco-ssd` logic. Currently `WebcamMonitor.jsx` detects Faces. I need to add `coco-ssd` model loading and detection loop alongside Face API.

2.  **Voice Activity Detection (VAD)**:
    *   **File**: `client/src/monitoring/WebcamMonitor.jsx`
    *   **Action**: `MCQExam.jsx` has VAD logic (`initAudio`). I should move or replicate this into `WebcamMonitor.jsx` so it works for **ALL** exams (as requested in prompt for "Continuous monitoring").

3.  **MCQ Integration**:
    *   **File**: `client/src/pages/MCQExam.jsx`
    *   **Action**: It already has `MonitorView` logic? No, it uses `WebcamMonitor`.
    *   **Fix**: Ensure `MCQExam` passes `enableDualCamera={true}` (It does).
    *   **Gap**: The prompt asked for "180 flip check". `MCQExam.jsx` *already has* `DeviceOrientation` check. If that fails (desktop), it prompts manual check. **Status: DONE**.

4.  **Teacher Dashboard**:
    *   **File**: `client/src/pages/TeacherDashboard.jsx`
    *   **Action**: It lists sessions. The `MonitorView` page (which I haven't checked yet) is where the "History" and "Playback" happens. I need to verify `MonitorView.jsx`.

5.  **Final Execution**:
    *   Update `WebcamMonitor.jsx` (Add Object Detection).
    *   Update `WebcamMonitor.jsx` (Add VAD).
    *   Verify `MonitorView` works for playback (if time permits, otherwise ensure live events are clear).
