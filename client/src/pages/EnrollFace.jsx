// client/src/pages/EnrollFace.jsx
import React from 'react';
import WebcamMonitor from '../monitoring/WebcamMonitor';
import { useNavigate } from 'react-router-dom';

export default function EnrollFace() {
  const userId = localStorage.getItem('userId');
  const navigate = useNavigate();

  if (!userId) {
    return (
      <div className="page">
        <div className="card">
          <div className="title">No user logged in</div>
          <div className="subtle">Please login first.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card wide-card">
        <div className="title">Enroll Face</div>
        <div className="subtle">Allow camera and place your face centered, enrollment runs when a face is detected.</div>
        <div style={{ marginTop: 12, marginBottom: 12 }}>
          <WebcamMonitor sessionId={'enroll-session'} userId={userId} enroll={true} />
        </div>
        <div className="actions">
          <button className="button" onClick={() => navigate('/')}>Back to Home</button>
        </div>
      </div>
    </div>
  );
}
