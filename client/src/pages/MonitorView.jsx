import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import API from '../services/api';

const ENDPOINT = window.location.hostname === 'localhost' ? 'http://localhost:5000' : '/';

export default function MonitorView() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [logs, setLogs] = useState([]);
    const [session, setSession] = useState(null);
    const [studentName, setStudentName] = useState('Student');
    const [studentEmail, setStudentEmail] = useState('');
    const [liveImage, setLiveImage] = useState(null);
    const [riskScore, setRiskScore] = useState(0);
    const socketRef = useRef(null);

    useEffect(() => {
        // Fetch session details
        async function fetchSession() {
            try {
                const { data } = await API.get(`/session/${sessionId}`);
                if (data.ok) {
                    setSession(data.session);
                    setStudentName(data.session.userId?.name || 'Student');
                    setStudentEmail(data.session.userId?.email || '');
                    setRiskScore(data.session.riskScore || 0);
                    if (data.events) {
                        setLogs(data.events.reverse()); // Show newest first
                    }
                }
            } catch (err) {
                console.error('Failed to fetch session:', err);
            }
        }
        fetchSession();

        // Socket connection
        const s = io(ENDPOINT);
        socketRef.current = s;
        s.emit('join-teacher');
        s.emit('join-session', { sessionId });

        // Listen for alerts
        s.on('student-alert', (data) => {
            if (data.sessionId === sessionId) {
                setLogs(prev => [data, ...prev]);
                if (data.userName) setStudentName(data.userName);
            }
        });

        // Listen for stream
        s.on('student-stream', (data) => {
            if (data.sessionId === sessionId) {
                setLiveImage(data.image);
            }
        });

        s.on('monitor-event', (data) => {
            if (data.sessionId === sessionId) {
                setLogs(prev => [data, ...prev]);
            }
        });

        // Refresh session data periodically
        const interval = setInterval(fetchSession, 10000);

        return () => {
            s.disconnect();
            clearInterval(interval);
        };
    }, [sessionId]);

    function getLogStyle(type) {
        const styles = {
            'FACE_MISSING': { color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)' },
            'FACE_PRESENT': { color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' },
            'MULTIPLE_FACES': { color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', fontWeight: 'bold' },
            'FACE_MISMATCH': { color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', fontWeight: 'bold' },
            'TAB_SWITCH': { color: '#fbbf24', background: 'rgba(251, 191, 36, 0.1)' },
            'MOBILE_USE_DETECTED': { color: '#ec4899', background: 'rgba(236, 72, 153, 0.1)', fontWeight: 'bold' },
            'MOBILE_DETECTED': { color: '#ec4899', background: 'rgba(236, 72, 153, 0.1)', fontWeight: 'bold' },
            'MOBILE_CONNECTED': { color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' },
            'OBJECT_DETECTED': { color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', fontWeight: 'bold' },
            'COPY': { color: '#3b82f6', background: 'rgba(59, 130, 246, 0.1)' },
            'PASTE': { color: '#3b82f6', background: 'rgba(59, 130, 246, 0.1)' },
            'VOICE_DETECTED': { color: '#8b5cf6', background: 'rgba(139, 92, 246, 0.1)' },
            'GAZE_AWAY': { color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)' },
            'SCREEN_FLIP_DETECTED': { color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' },
        };
        return styles[type] || { color: 'var(--text-main)', background: 'rgba(255, 255, 255, 0.05)' };
    }

    function getLogIcon(type) {
        const icons = {
            'FACE_MISSING': '👤❌',
            'FACE_PRESENT': '👤✓',
            'MULTIPLE_FACES': '👥⚠️',
            'FACE_MISMATCH': '👤🚫',
            'TAB_SWITCH': '🔄',
            'MOBILE_USE_DETECTED': '📱🚫',
            'MOBILE_DETECTED': '👀📱',
            'MOBILE_CONNECTED': '📱✓',
            'OBJECT_DETECTED': '📱📱',
            'COPY': '📋',
            'PASTE': '📄',
            'VOICE_DETECTED': '🎤',
            'GAZE_AWAY': '👀',
            'SCREEN_FLIP_DETECTED': '💻',
        };
        return icons[type] || '📝';
    }

    function getRiskLevel(score) {
        if (score > 50) return { level: 'High', color: 'var(--danger)' };
        if (score > 20) return { level: 'Medium', color: '#f59e0b' };
        return { level: 'Low', color: 'var(--success)' };
    }

    const riskInfo = getRiskLevel(riskScore);
    const logCounts = {};
    logs.forEach(log => {
        logCounts[log.type] = (logCounts[log.type] || 0) + 1;
    });

    return (
        <div className="page">
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0px', width: '100%', maxWidth: '1600px' }}>

                {/* Left Column: Video & Status */}
                <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div>
                            <h2 className="title">Monitoring: {studentName}</h2>
                            <p className="subtle" style={{ fontSize: '12px' }}>{studentEmail}</p>
                        </div>
                        <div style={{ display: "flex", gap: "10px" }}>
                            <button className="button" onClick={() => navigate('/teacher/dashboard')}>Back to List</button>
                        </div>
                    </div>

                    <div style={{
                        background: '#000',
                        height: '400px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '8px',
                        marginBottom: '20px',
                        overflow: 'hidden',
                        border: '2px solid var(--primary)'
                    }}>
                        {liveImage ? (
                            <img src={liveImage} alt="Live Stream" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                            <div style={{ textAlign: 'center' }}>
                                <p className="subtle">Waiting for video stream...</p>
                                <p className="subtle" style={{ fontSize: '12px', marginTop: '10px' }}>Student camera feed will appear here</p>
                            </div>
                        )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                        <div style={{ padding: '15px', background: 'rgba(15, 23, 42, 0.5)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                            <h4 style={{ marginBottom: '10px' }}>Session Status</h4>
                            <p className="subtle">ID: {sessionId.slice(-8)}</p>
                            <p className="subtle">Type: {session?.type || 'N/A'}</p>
                            <p className="subtle">Status: <span style={{ color: session?.status === 'running' ? 'var(--success)' : 'var(--text-muted)' }}>
                                {session?.status === 'running' ? 'Active' : 'Finished'}
                            </span></p>
                        </div>
                        <div style={{ padding: '15px', background: 'rgba(15, 23, 42, 0.5)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                            <h4 style={{ marginBottom: '10px' }}>Risk Assessment</h4>
                            <p className="subtle">Score: <span style={{ color: riskInfo.color, fontWeight: 'bold' }}>{riskScore}</span></p>
                            <p className="subtle">Level: <span style={{ color: riskInfo.color, fontWeight: 'bold' }}>{riskInfo.level}</span></p>
                            <p className="subtle">Total Events: {logs.length}</p>
                        </div>
                    </div>

                    <div style={{ padding: '15px', background: 'rgba(15, 23, 42, 0.5)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                        <h4 style={{ marginBottom: '10px' }}>Event Summary</h4>
                        {Object.keys(logCounts).length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                {Object.entries(logCounts).map(([type, count]) => (
                                    <span key={type} className="status" style={getLogStyle(type)}>
                                        {getLogIcon(type)} {type}: {count}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="subtle">No events recorded</p>
                        )}
                    </div>
                </div>

                {/* Right Column: Logs */}
                <div className="card" style={{ maxHeight: '85vh', overflowY: 'auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <h3>Activity Log</h3>
                        <span className="subtle" style={{ fontSize: '12px' }}>{logs.length} events</span>
                    </div>
                    {logs.length === 0 ? (
                        <p className="subtle">No activity recorded yet.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {logs.map((log, i) => (
                                <div
                                    key={i}
                                    style={{
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid rgba(255, 255, 255, 0.1)',
                                        ...getLogStyle(log.type)
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '5px' }}>
                                        <div style={{ fontSize: '18px' }}>{getLogIcon(log.type)}</div>
                                        <div style={{ fontSize: '11px', opacity: 0.7 }}>
                                            {new Date(log.ts || log.timestamp || Date.now()).toLocaleTimeString()}
                                        </div>
                                    </div>
                                    <div style={{ fontWeight: 600, marginBottom: '5px', fontSize: '14px' }}>{log.type}</div>
                                    {log.meta && Object.keys(log.meta).length > 0 && (
                                        <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '5px' }}>
                                            {JSON.stringify(log.meta, null, 2)}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
