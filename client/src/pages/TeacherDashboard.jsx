import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

export default function TeacherDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [sessions, setSessions] = useState([]);
    const [activeExams, setActiveExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newExamTitle, setNewExamTitle] = useState("");
    const [newExamSubject, setNewExamSubject] = useState("");
    const [showCodeModal, setShowCodeModal] = useState(false);
    const [selectedCode, setSelectedCode] = useState({ code: "", output: "", student: "", time: "" });

    useEffect(() => {
        const u = JSON.parse(localStorage.getItem("user"));
        if (!u || u.role !== "teacher") {
            navigate("/login");
            return;
        }
        setUser(u);
        fetchData();

        // Refresh every 5 seconds
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [navigate]);

    async function fetchData() {
        try {
            const sessRes = await API.get("/session/active?all=true").catch(() => ({ data: { sessions: [] } }));
            const examRes = await API.get("/exam/list").catch(() => ({ data: { exams: [] } }));

            if (sessRes.data.ok) setSessions(sessRes.data.sessions || []);
            if (examRes.data.ok) setActiveExams(examRes.data.exams || []);
        } catch (err) {
            console.error("Failed to fetch data:", err);
        } finally {
            setLoading(false);
        }
    }

    async function handleCreateExam() {
        if (!newExamTitle) return alert("Title is required");
        try {
            await API.post("/exam/create", {
                title: newExamTitle,
                subject: newExamSubject,
                createdBy: user.id
            });
            setShowCreateModal(false);
            setNewExamTitle("");
            setNewExamSubject("");
            fetchData();
            alert("Exam Created Successfully!");
        } catch (err) {
            alert("Failed to create exam");
        }
    }

    function getStatusBadge(session) {
        if (session.status === 'running') {
            return <span className="status" style={{ background: "rgba(16, 185, 129, 0.2)", color: "var(--success)" }}>Active</span>;
        }
        return <span className="status" style={{ background: "rgba(107, 114, 128, 0.2)", color: "var(--text-muted)" }}>Finished</span>;
    }

    function getRiskBadge(riskScore) {
        if (riskScore > 50) {
            return <span className="status" style={{ background: "rgba(239, 68, 68, 0.2)", color: "var(--danger)" }}>High Risk</span>;
        } else if (riskScore > 20) {
            return <span className="status" style={{ background: "rgba(245, 158, 11, 0.2)", color: "#f59e0b" }}>Medium Risk</span>;
        }
        return <span className="status" style={{ background: "rgba(16, 185, 129, 0.2)", color: "var(--success)" }}>Low Risk</span>;
    }

    function getTypeLabel(type) {
        const labels = {
            exam: "📝 Exam",
            pomodoro: "⏱️ Pomodoro",
            mcq: "❓ MCQ"
        };
        return labels[type] || type;
    }

    if (!user) {
        return <div className="page"><div className="card">Loading...</div></div>;
    }

    const activeSessions = sessions.filter(s => s.status === 'running');
    const pastSessions = sessions.filter(s => s.status !== 'running');

    function openCodeModal(session) {
        const code = session?.meta?.code || "";
        const output = session?.meta?.output || "";
        const student = session?.userId?.name || "Unknown Student";
        const time = session?.endTime ? new Date(session.endTime).toLocaleString() : "";
        setSelectedCode({ code, output, student, time });
        setShowCodeModal(true);
    }

    return (
        <div className="page">
            <div className="wide-card card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                    <div>
                        <h1 className="title">Teacher Dashboard</h1>
                        <p className="subtle">Monitor active student sessions & View History</p>
                    </div>
                    <div style={{ display: "flex", gap: "10px" }}>
                        <button className="button" style={{ background: "var(--primary)" }} onClick={() => setShowCreateModal(true)}>
                            + Create Exam
                        </button>
                        <button className="button" onClick={() => {
                            localStorage.clear();
                            navigate("/login");
                        }}>Logout</button>
                    </div>
                </div>

                {/* Create Exam Modal (Simple inline for now) */}
                {showCreateModal && (
                    <div style={{ marginBottom: "20px", padding: "20px", background: "rgba(255,255,255,0.05)", borderRadius: "8px", border: "1px solid var(--border)" }}>
                        <h3>Create New Exam</h3>
                        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                            <input
                                className="input"
                                placeholder="Exam Title (e.g. Midterm Physics)"
                                value={newExamTitle}
                                onChange={e => setNewExamTitle(e.target.value)}
                                style={{ flex: 1 }}
                            />
                            <input
                                className="input"
                                placeholder="Subject (Optional)"
                                value={newExamSubject}
                                onChange={e => setNewExamSubject(e.target.value)}
                                style={{ flex: 1 }}
                            />
                        </div>
                        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                            <button className="button button-primary" onClick={handleCreateExam}>Save & Publish</button>
                            <button className="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                        </div>
                    </div>
                )}

                {/* Existing Exams List */}
                <h3 style={{ marginBottom: "15px" }}>Published Exams</h3>
                {activeExams.length === 0 ? (
                    <p className="subtle" style={{ marginBottom: "30px" }}>No exams created yet.</p>
                ) : (
                    <div style={{ display: "flex", gap: "15px", flexWrap: "wrap", marginBottom: "30px" }}>
                        {activeExams.map(ex => (
                            <div key={ex._id} style={{ padding: "15px", background: "rgba(99, 102, 241, 0.1)", border: "1px solid var(--primary)", borderRadius: "8px", minWidth: "200px" }}>
                                <strong>{ex.title}</strong>
                                <p className="subtle">{ex.subject || "General"}</p>
                                <div style={{ fontSize: "12px", marginTop: "5px", color: "var(--success)" }}>● Active</div>
                            </div>
                        ))}
                    </div>
                )}

                {loading ? (
                    <p className="subtle">Loading sessions...</p>
                ) : (
                    <>
                        <h3 style={{ marginBottom: "15px" }}>Active Sessions ({activeSessions.length})</h3>
                        {activeSessions.length === 0 ? (
                            <p className="subtle">No active sessions.</p>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                {activeSessions.map((session) => (
                                    <div
                                        key={session._id}
                                        style={{
                                            padding: "15px",
                                            background: "rgba(16, 185, 129, 0.1)",
                                            border: "1px solid var(--success)",
                                            borderRadius: "8px",
                                            cursor: "pointer",
                                            transition: "all 0.2s"
                                        }}
                                        onClick={() => navigate(`/teacher/monitor/${session._id}`)}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                                            <div>
                                                <strong style={{ fontSize: "18px" }}>
                                                    {session.userId?.name || "Unknown Student"}
                                                </strong>
                                                <span style={{ marginLeft: '10px', fontSize: '12px', background: 'var(--success)', color: '#000', padding: '2px 8px', borderRadius: '10px' }}>LIVE</span>
                                                <div className="subtle" style={{ fontSize: "12px", marginTop: "4px" }}>
                                                    {session.userId?.email || "No email"}
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                                {getRiskBadge(session.riskScore || 0)}
                                                {session?.meta?.code && (
                                                    <button
                                                        className="button"
                                                        style={{ height: '30px', fontSize: '12px', padding: '0 10px' }}
                                                        onClick={(e) => { e.stopPropagation(); openCodeModal(session); }}
                                                    >
                                                        View Code
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div style={{ display: "flex", gap: "15px", marginTop: "10px", flexWrap: "wrap" }}>
                                            <div className="subtle">
                                                <strong>Type:</strong> {getTypeLabel(session.type || 'exam')}
                                            </div>
                                            <div className="subtle">
                                                <strong>Started:</strong> {session.startTime ? new Date(session.startTime).toLocaleString() : 'N/A'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <h3 style={{ marginTop: "30px", marginBottom: "15px" }}>Past Sessions (History)</h3>
                        <div style={{ overflowX: 'auto', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Type</th>
                                        <th>Date</th>
                                        <th>Score</th>
                                        <th>Risk Score</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pastSessions.map((session) => (
                                        <tr key={session._id}>
                                            <td>
                                                <div>{session.userId?.name || "Unknown"}</div>
                                                <div className="subtle" style={{ fontSize: '11px' }}>{session.userId?.email}</div>
                                            </td>
                                            <td>{getTypeLabel(session.type)}</td>
                                            <td>{session.startTime ? new Date(session.startTime).toLocaleDateString() : 'N/A'}</td>
                                            <td>{session.score !== undefined ? session.score + (session.type === 'mcq' ? '%' : '') : '-'}</td>
                                            <td>{getRiskBadge(session.riskScore || 0)}</td>
                                            <td><span className="status">Finished</span></td>
                                            <td>
                                                <button className="button" style={{ height: '30px', fontSize: '12px', padding: '0 10px' }} onClick={() => navigate(`/teacher/monitor/${session._id}`)}>
                                                    View Report
                                                </button>
                                                {session?.meta?.code && (
                                                    <button
                                                        className="button"
                                                        style={{ height: '30px', fontSize: '12px', padding: '0 10px', marginLeft: '8px', background: 'var(--primary)' }}
                                                        onClick={() => openCodeModal(session)}
                                                    >
                                                        View Code
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {pastSessions.length === 0 && (
                                        <tr>
                                            <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }} className="subtle">No past sessions found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {showCodeModal && (
                            <div style={{ marginTop: "20px", padding: "20px", background: "rgba(255,255,255,0.05)", borderRadius: "8px", border: "1px solid var(--border)" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <h3>Submitted Code</h3>
                                    <button className="button" onClick={() => setShowCodeModal(false)}>Close</button>
                                </div>
                                <div className="subtle" style={{ marginTop: "6px" }}>
                                    <strong>Student:</strong> {selectedCode.student} {selectedCode.time && <span style={{ marginLeft: 8 }}>• {selectedCode.time}</span>}
                                </div>
                                <div style={{ marginTop: "12px" }}>
                                    <div className="title" style={{ marginBottom: "8px" }}>Code</div>
                                    <pre className="editor" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", minHeight: "160px" }}>{selectedCode.code || "No code submitted"}</pre>
                                </div>
                                <div style={{ marginTop: "12px" }}>
                                    <div className="title" style={{ marginBottom: "8px" }}>Output</div>
                                    <pre className="editor" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", minHeight: "120px" }}>{selectedCode.output || "No output"}</pre>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
