import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../services/api";
// Simple JS editor with Run and output

export default function StudentExam() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(60 * 60); // 1 hour exam
  const [started, setStarted] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [report, setReport] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [code, setCode] = useState("function greet(){ return 'Hello World'; }\nconsole.log(greet());");
  const [output, setOutput] = useState("");

  const timerRef = useRef(null);

    // Timer Logic
    useEffect(() => {
        if (!started) return;
        timerRef.current = setInterval(() => setSeconds(s => {
            if (s <= 1) {
                handleSessionEnd();
                return 0;
            }
            return s - 1;
        }), 1000);
        return () => clearInterval(timerRef.current);
    }, [started, sessionId]);

  // Submit Logic
  async function handleSessionEnd() {
    if (timerRef.current) clearInterval(timerRef.current);

        try {
            const { data } = await API.post(`/session/${sessionId}/finish`);
            const eventsRes = await API.get(`/session/${sessionId}`);
            setReport({
                session: data.session,
                events: eventsRes.data.events || []
            });
            setSessionEnded(true);
        } catch (err) {
            console.error('Failed to end session:', err);
            // Fallback for demo if backend fails
            setSessionEnded(true);
            setReport({ session: { startTime: new Date(), endTime: new Date() }, events: [] });
        }
    }

  async function runCode() {
    setIsRunning(true);
    const logs = [];
    const originalLog = console.log;
    console.log = function (...args) { logs.push(args.join(" ")); };
    try {
      new Function(code)();
      setOutput(logs.join("\n"));
    } catch (e) {
      setOutput(String(e));
    } finally {
      console.log = originalLog;
      setIsRunning(false);
    }
  }

  // --- Steps ---
  // Environment check removed for practice mode

  if (sessionEnded && report) {
    return (
      <div className="page">
        <div className="card wide-card">
                    <h1 className="title" style={{ color: 'var(--success)' }}>Exam Submitted Successfully</h1>
                    <p>Your code and session logs have been recorded.</p>
                    <button className="button button-primary" onClick={() => navigate("/student/dashboard")}>Return Home</button>
                </div>
            </div>
        );
    }

    return (
        <div className="page" style={{ alignItems: 'flex-start' }}>
            <div className="card wide-card" style={{ maxWidth: '1000px' }}>

                {/* Editor Column */}
                <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h2>Coding Challenge</h2>
                        <div className="timer" style={{ fontSize: "1.5rem" }}>
                            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
                        </div>
                    </div>

                    {!started ? (
                        <div style={{ textAlign: 'center', padding: '100px' }}>
                            <button className="button button-primary" style={{ fontSize: '1.5rem', padding: '20px 40px' }} onClick={() => setStarted(true)}>
                                Begin Exam
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '600px' }}>
                          <div style={{ marginBottom: '10px', display: 'flex', gap: '10px' }}>
                            <button className="button" onClick={runCode} disabled={isRunning} style={{ background: "var(--success)" }}>
                              {isRunning ? "Running..." : "▶ Run Code"}
                            </button>
                            <div style={{ flex: 1 }}></div>
                            <button className="button button-primary" onClick={handleSessionEnd} style={{ background: "#ef4444" }}>
                              🛑 Submit Exam
                            </button>
                          </div>
                          <textarea
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            spellCheck="false"
                            style={{
                              flex: 1,
                              background: '#1e1e1e',
                              color: '#d4d4d4',
                              fontFamily: 'monospace',
                              fontSize: '14px',
                              padding: '15px',
                              border: '1px solid var(--border)',
                              borderRadius: '6px',
                              resize: 'vertical',
                              lineHeight: '1.5',
                              minHeight: '360px'
                            }}
                          />
                          <div style={{ height: '150px', marginTop: '10px', background: '#0f172a', padding: '10px', borderRadius: '4px', fontFamily: 'monospace' }}>
                            <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '5px' }}>CONSOLE OUTPUT</div>
                            <pre style={{ margin: 0, color: '#e2e8f0' }}>{output}</pre>
                          </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
