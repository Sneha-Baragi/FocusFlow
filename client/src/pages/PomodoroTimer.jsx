import React, { useState, useEffect, useRef } from "react";
import WebcamMonitor from "../monitoring/WebcamMonitor";
import { useParams, useNavigate } from "react-router-dom";
import API from "../services/api";

export default function PomodoroTimer() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [timeLeft, setTimeLeft] = useState(25 * 60);
    const [isActive, setIsActive] = useState(false);
    const [isFacePresent, setIsFacePresent] = useState(false); // Default false until camera loads
    const [activeTime, setActiveTime] = useState(0);
    const [sessionEnded, setSessionEnded] = useState(false);
    const [report, setReport] = useState(null);
    const userId = localStorage.getItem("userId");
    const [code, setCode] = useState("// Practice code here\nconsole.log('Hello FocusFlow');");
    const [output, setOutput] = useState("");

    // Main Timer Loop
    useEffect(() => {
        let interval = null;
        // Timer runs ONLY if Active AND Face is Present
        if (isActive && isFacePresent && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft((t) => t - 1);
                setActiveTime((t) => t + 1); // Increment active focus time
            }, 1000);
        } else if (timeLeft === 0) {
            handleSessionEnd();
        }
        return () => clearInterval(interval);
    }, [isActive, isFacePresent, timeLeft]);

    // Tab switch and copy/paste detection
    useEffect(() => {
        const handleVisibility = () => {
            if (document.hidden) {
                API.post("/monitor/event", { sessionId, userId, type: "TAB_SWITCH", meta: { timestamp: new Date() } }).catch(() => { });
                setIsActive(false);
            }
        };
        const handleKeys = (e) => {
            if (e.ctrlKey && e.key.toLowerCase() === 'v') {
                API.post('/monitor/event', { sessionId, userId, type: 'PASTE', meta: { timestamp: new Date() } }).catch(() => { });
            }
            if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                API.post('/monitor/event', { sessionId, userId, type: 'COPY', meta: { timestamp: new Date() } }).catch(() => { });
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        document.addEventListener('keydown', handleKeys);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            document.removeEventListener('keydown', handleKeys);
        };
    }, [sessionId, userId]);

    async function handleSessionEnd() {
        try {
            // Send report to backend
            const { data } = await API.post(`/session/${sessionId}/finish`, { activeTime });
            setIsActive(false);
            navigate("/student/dashboard");
        } catch (err) {
            console.error('Failed to end session:', err);
            navigate("/student/dashboard");
        }
    }

    async function handleSubmit() {
        try {
            const { data } = await API.post(`/session/${sessionId}/finish`, { activeTime, meta: { code, output } });
            setIsActive(false);
            navigate("/student/dashboard");
        } catch (err) {
            console.error('Failed to submit code:', err);
            navigate("/student/dashboard");
        }
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? "0" : ""}${s}`;
    }

    // No completion page; navigate directly after end

    return (
        <div className="page">
            <div className="card wide-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%', maxWidth: '1600px' }}>
                {/* Left: Timer + Camera */}
                <div>
                    <h1 className="title">Pomodoro Focus Flow</h1>
                    <div style={{ textAlign: "center", margin: "20px 0" }}>
                        <div className="timer" style={{
                            fontSize: "4rem",
                            color: isFacePresent ? "var(--success)" : "var(--danger)",
                            fontFamily: "monospace"
                        }}>
                            {formatTime(timeLeft)}
                        </div>
                        {!isFacePresent && isActive && (
                            <h3 style={{ color: "var(--danger)", marginTop: "10px" }}>⚠️ PAUSED: Face Not Detected</h3>
                        )}
                        {isFacePresent && isActive && (
                            <h3 style={{ color: "var(--success)", marginTop: "10px" }}>👁️ Focused</h3>
                        )}
                    </div>
                    <div className="actions" style={{ justifyContent: "center", gap: "20px" }}>
                        <button className="button button-primary" onClick={() => setIsActive(!isActive)}>
                            {isActive ? "PAUSE" : "START FOCUS"}
                        </button>
                        <button className="button" onClick={handleSessionEnd}>End Early</button>
                    </div>
                    <div style={{ marginTop: "20px", height: "420px", overflow: "hidden", borderRadius: "8px", border: "1px solid var(--border)" }}>
                        <WebcamMonitor
                            sessionId={sessionId}
                            userId={userId}
                            enroll={false}
                            onFaceStatusChange={(present) => setIsFacePresent(present)}
                        />
                    </div>
                </div>

                {/* Right: Editor + Output */}
                <div>
                    <h3 style={{ marginBottom: '8px' }}>Coding Challenge</h3>
                    <textarea
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        spellCheck="false"
                        style={{
                            width: '100%',
                            minHeight: '280px',
                            background: '#1e1e1e',
                            color: '#e2e8f0',
                            fontFamily: 'monospace',
                            fontSize: '14px',
                            padding: '12px',
                            border: '1px solid var(--border)',
                            borderRadius: '6px',
                            resize: 'vertical',
                            lineHeight: '1.5'
                        }}
                    />
                    <div className="actions" style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
                        <button className="button" style={{ background: 'var(--success)' }} onClick={() => {
                            const logs = [];
                            const originalLog = console.log;
                            console.log = function (...args) { logs.push(args.join(" ")); };
                            try {
                                // Execute JS snippets only
                                new Function(code)();
                                setOutput(logs.join("\n"));
                            } catch (e) {
                                setOutput(String(e));
                            } finally {
                                console.log = originalLog;
                            }
                        }}>Run Code</button>
                        <button className="button" style={{ background: '#ef4444' }} onClick={handleSubmit}>Submit Exam</button>
                    </div>
                    <div style={{ height: '150px', marginTop: '10px', background: '#0f172a', padding: '10px', borderRadius: '4px', fontFamily: 'monospace' }}>
                        <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '5px' }}>CONSOLE OUTPUT</div>
                        <pre style={{ margin: 0, color: '#e2e8f0' }}>{output}</pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
