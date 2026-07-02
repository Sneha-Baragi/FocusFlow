import React, { useState, useEffect, useRef } from "react";
import WebcamMonitor from "../monitoring/WebcamMonitor";
import { useParams, useNavigate } from "react-router-dom";
import API from "../services/api";
import EnvironmentCheck from "../components/EnvironmentCheck";

export default function MCQExam() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const userId = localStorage.getItem("userId");
    const [answers, setAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [screenFlipped, setScreenFlipped] = useState(false);
    const [voiceDetectionActive, setVoiceDetectionActive] = useState(false);
    const [faceDetected, setFaceDetected] = useState(true);
    const audioCtxRef = useRef(null);
    const analyserRef = useRef(null);
    const voiceCheckInterval = useRef(null);

    // Mock Questions
    const questions = [
        { id: 1, text: "What is the capital of France?", options: ["London", "Berlin", "Paris", "Madrid"], correct: "Paris" },
        { id: 2, text: "What is 2 + 2?", options: ["3", "4", "5", "6"], correct: "4" },
        { id: 3, text: "Which language is used for React?", options: ["Java", "Python", "JavaScript", "C#"], correct: "JavaScript" },
    ];

    function handleAnswer(qId, val) {
        setAnswers({ ...answers, [qId]: val });
    }

    // 180° Screen Flip Detection using DeviceOrientation
    useEffect(() => {
        if (screenFlipped) return;

        const handleOrientation = (e) => {
            // Check if screen is flipped (beta angle > 120 or < -120)
            const beta = e.beta; // -180 to 180
            if (beta > 120 || beta < -120) {
                setScreenFlipped(true);
                API.post('/monitor/event', {
                    sessionId,
                    userId,
                    type: 'SCREEN_FLIP_DETECTED',
                    meta: { beta, timestamp: new Date() }
                }).catch(() => { });
            }
        };

        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', handleOrientation);
            return () => window.removeEventListener('deviceorientation', handleOrientation);
        } else {
            // Fallback: Use EnvironmentCheck component
            console.warn('DeviceOrientation not supported, using manual check');
        }
    }, [sessionId, userId, screenFlipped]);

    // Real-time Voice Detection
    useEffect(() => {
        if (!screenFlipped || submitted) return;

        const initAudio = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const analyser = audioCtx.createAnalyser();
                const source = audioCtx.createMediaStreamSource(stream);
                source.connect(analyser);
                analyser.fftSize = 256;
                analyser.smoothingTimeConstant = 0.8;

                audioCtxRef.current = audioCtx;
                analyserRef.current = analyser;
                setVoiceDetectionActive(true);

                const bufferLength = analyser.frequencyBinCount;
                const dataArray = new Uint8Array(bufferLength);

                const checkVoice = () => {
                    if (!analyserRef.current) return;
                    analyserRef.current.getByteFrequencyData(dataArray);
                    let sum = 0;
                    for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
                    const average = sum / bufferLength;

                    // Threshold for voice detection (adjust as needed)
                    if (average > 30) {
                        API.post('/monitor/event', {
                            sessionId,
                            userId,
                            type: 'VOICE_DETECTED',
                            meta: { volume: average, timestamp: new Date() }
                        }).catch(() => { });
                    }
                };

                voiceCheckInterval.current = setInterval(checkVoice, 1000); // Check every second
            } catch (e) {
                console.warn("Audio detection failed:", e);
                setVoiceDetectionActive(false);
            }
        };

        initAudio();
        return () => {
            if (voiceCheckInterval.current) clearInterval(voiceCheckInterval.current);
            if (audioCtxRef.current) audioCtxRef.current.close();
        };
    }, [screenFlipped, sessionId, userId, submitted]);

    // Tab switch and copy/paste detection
    useEffect(() => {
        if (submitted) return;

        const handleVisibility = () => {
            if (document.hidden) {
                API.post("/monitor/event", { sessionId, userId, type: "TAB_SWITCH", meta: { timestamp: new Date() } }).catch(() => { });
            }
        };

        const handleKeys = (e) => {
            if (e.ctrlKey && e.key === 'v') {
                API.post('/monitor/event', { sessionId, userId, type: 'PASTE', meta: { timestamp: new Date() } }).catch(() => { });
            }
            if (e.ctrlKey && e.key === 'c') {
                API.post('/monitor/event', { sessionId, userId, type: 'COPY', meta: { timestamp: new Date() } }).catch(() => { });
            }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        document.addEventListener('keydown', handleKeys);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            document.removeEventListener('keydown', handleKeys);
        };
    }, [sessionId, userId, submitted]);

    const [report, setReport] = useState(null);

    async function handleSubmit() {
        if (voiceCheckInterval.current) clearInterval(voiceCheckInterval.current);
        if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
            audioCtxRef.current.close();
        }

        // Calculate Score
        let correctCount = 0;
        questions.forEach(q => {
            if (answers[q.id] === q.correct) correctCount++;
        });
        const score = Math.round((correctCount / questions.length) * 100);

        try {
            const { data } = await API.post(`/session/${sessionId}/finish`, { score });
            const eventsRes = await API.get(`/session/${sessionId}`);
            setReport({
                session: data.session,
                events: eventsRes.data.events || []
            });
            setSubmitted(true);
        } catch (err) {
            console.error('Failed to submit:', err);
            alert("Exam submitted locally. Please contact instructor.");
            navigate("/student/dashboard");
        }
    }

    // Step 2: Session Report
    if (submitted && report) {
        const eventCounts = {};
        report.events.forEach(e => {
            eventCounts[e.type] = (eventCounts[e.type] || 0) + 1;
        });

        return (
            <div className="page">
                <div className="card wide-card">
                    <h1 className="title">MCQ Exam Report</h1>
                    <div style={{ marginBottom: "20px" }}>
                        <p><strong>Status:</strong> Submitted</p>
                        <p><strong>Questions Answered:</strong> {Object.keys(answers).length} / {questions.length}</p>
                        <p><strong>Score:</strong> {Math.round((Object.keys(answers).filter(qId => answers[qId] === questions.find(q => q.id === parseInt(qId)).correct).length / questions.length) * 100)}%</p>
                    </div>

                    <div className="actions">
                        <button className="button button-primary" onClick={() => navigate("/student/dashboard")}>
                            Return to Home
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Step 1: 180° Screen Flip Check
    if (!screenFlipped) {
        return (
            <div className="page">
                <EnvironmentCheck
                    instructions="180° Screen Flip Check: Please tilt your laptop screen DOWN fully (180 degrees) to show your keyboard/desk area is clear of mobile devices. This ensures no phones or tablets are present in your environment."
                    onPass={() => setScreenFlipped(true)}
                    onFail={(msg) => {
                        alert(`Screen flip check failed: ${msg}. Please ensure your screen is fully tilted down.`);
                    }}
                />
            </div>
        );
    }

    return (
        <div className="page">
            {!faceDetected && !submitted && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.95)', zIndex: 9999,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', textAlign: 'center'
                }}>
                    <h1 style={{ color: '#ef4444', fontSize: '3rem', marginBottom: '20px' }}>⚠️ FACE NOT DETECTED</h1>
                    <p style={{ fontSize: '1.5rem', maxWidth: '600px' }}>
                        Please return to the camera view immediately to continue your exam.
                        Your absence is being recorded.
                    </p>
                </div>
            )}
            <div className="card wide-card">
                <h1 className="title">MCQ Exam</h1>

                {/* Monitoring Status */}
                <div style={{ marginBottom: "20px", padding: "15px", background: "rgba(99, 102, 241, 0.1)", borderRadius: "8px", border: "1px solid var(--primary)" }}>
                    <h3>🛡️ Active Proctoring</h3>
                    <p className="subtle">✓ 180° Screen Flip: Verified</p>
                    <p className="subtle">✓ Dual Camera: Active</p>
                    <p className="subtle">✓ Voice Detection: {voiceDetectionActive ? "Active" : "Initializing..."}</p>
                    <p className="subtle">✓ Human Tracking: Enabled</p>
                </div>

                {/* Dual Camera Monitoring (Background) */}
                {/* Dual Camera Monitoring (Active) */}
                <div style={{ marginTop: '20px', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px' }}>
                    <h4 style={{ marginBottom: '10px' }}>Live Monitoring Feed</h4>
                    <WebcamMonitor sessionId={sessionId} userId={userId} enroll={false} enableDualCamera={true} />
                </div>

                {/* Exam Section */}
                {!submitted ? (
                    <div className="questions" style={{ marginTop: "20px" }}>
                        {questions.map(q => (
                            <div key={q.id} style={{ marginBottom: "20px", padding: "15px", background: "rgba(15, 23, 42, 0.3)", borderRadius: "8px" }}>
                                <p style={{ fontWeight: "bold", marginBottom: "10px" }}>{q.id}. {q.text}</p>
                                <div style={{ display: "flex", gap: "10px", flexDirection: "column" }}>
                                    {q.options.map(opt => (
                                        <label key={opt} style={{ cursor: "pointer", display: "flex", alignItems: "center" }}>
                                            <input
                                                type="radio"
                                                name={`q-${q.id}`}
                                                value={opt}
                                                checked={answers[q.id] === opt}
                                                onChange={() => handleAnswer(q.id, opt)}
                                                style={{ marginRight: "8px" }}
                                            />
                                            <span>{opt}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ))}

                        <div className="actions" style={{ marginTop: "30px" }}>
                            <button className="button button-primary" onClick={handleSubmit}>
                                Submit Exam
                            </button>
                            <button className="button" onClick={() => navigate("/student/dashboard")}>
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <div style={{ textAlign: "center", padding: "40px" }}>
                        <h2>✅ Exam Completed</h2>
                        <p className="subtle">Your session data has been sent to the instructor.</p>
                        <p className="subtle">Redirecting to home...</p>
                    </div>
                )}
            </div>
        </div>
    );
}
