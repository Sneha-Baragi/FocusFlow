import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentExam from "./pages/StudentExam";
import PomodoroTimer from "./pages/PomodoroTimer";
import MCQExam from "./pages/MCQExam";
import MonitorView from "./pages/MonitorView";
import EnrollFace from "./pages/EnrollFace";
import Practice from "./components/Practice";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />

        {/* Student Routes */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/exam/:sessionId" element={<StudentExam />} />
        <Route path="/student/pomodoro/:sessionId" element={<PomodoroTimer />} />
        <Route path="/student/mcq/:sessionId" element={<MCQExam />} />
        <Route path="/practice" element={<Practice />} />

        {/* Teacher Routes */}
        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
        <Route path="/teacher/monitor/:sessionId" element={<MonitorView />} />

        {/* Utilities */}
        <Route path="/enroll" element={<EnrollFace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
