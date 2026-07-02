import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

export default function StudentDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [availableExams, setAvailableExams] = useState([]);

    useEffect(() => {
        const u = JSON.parse(localStorage.getItem("user"));
        if (!u) {
            navigate("/login");
            return;
        }
        setUser(u);
        checkId(u);
        fetchExams();
    }, [navigate]);

    function checkId(u) {
        if (u.id && (u.id === 'offline_student_id' || u.id === 'offline_admin_id' || (typeof u.id === 'string' && !u.id.match(/^[0-9a-fA-F]{24}$/)))) {
            console.warn("Invalid user ID detected, clearing and redirecting to login");
            localStorage.clear();
            alert("Session expired. Please login again.");
            navigate("/login");
        }
    }

    async function fetchExams() {
        try {
            const { data } = await API.get("/exam/list"); // Reuse the same endpoint, security not tough here
            if (data.ok) setAvailableExams(data.exams || []);
        } catch (e) { console.error(e); }
    }

    async function startSession(type, examData = null) {
        if (loading) return;
        setLoading(true);
        try {
            const userId = user?.id || localStorage.getItem('userId');

            const startPayload = {
                userId: userId,
                testId: examData ? `EXAM-${examData._id}` : `T-${type}-${Date.now()}`,
                type: type
            };
            // Add meta if it's a specific exam
            if (examData) {
                // We might want to store exam title in meta
            }

            const { data } = await API.post("/session/start", startPayload);

            if (data.ok && data.session) {
                if (type === 'pomodoro') {
                    navigate(`/student/pomodoro/${data.session._id}`);
                } else if (type === 'mcq') {
                    navigate(`/student/mcq/${data.session._id}`);
                } else {
                    navigate(`/student/exam/${data.session._id}`);
                }
            } else {
                alert("Failed to start session. Please try again.");
            }
        } catch (err) {
            console.error(err);
            alert("Failed to start session");
        } finally {
            setLoading(false);
        }
    }

    if (!user) return <div className="page"><div className="card">Loading...</div></div>;

    return (
        <div className="page" style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="wide-card card" style={{ width: '100%', maxWidth: '1600px', padding: '24px' }}>
                <h1 className="title">Welcome, {user?.name}</h1>

                {/* Available Exams Section - New for Student */}
                {availableExams.length > 0 && (
                    <div style={{ marginBottom: "30px", padding: "20px", background: "rgba(99, 102, 241, 0.08)", borderRadius: "12px", border: "1px solid var(--primary)" }}>
                        <h3>📋 Available Exams</h3>
                        <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginTop: "12px" }}>
                            {availableExams.map(ex => (
                                <div key={ex._id} style={{ padding: "18px", background: "#0f172a", borderRadius: "12px", border: "1px solid #334155", minWidth: "280px", flex: "1 1 280px" }}>
                                    <strong style={{ fontSize: "16px" }}>{ex.title}</strong>
                                    <p className="subtle" style={{ margin: "5px 0" }}>{ex.subject}</p>
                                    <button
                                        className="button button-primary"
                                        style={{ width: "100%", marginTop: "12px", fontSize: "14px" }}
                                        onClick={() => startSession('exam', ex)}
                                    >
                                        Start Exam
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <h3 style={{ marginBottom: "15px" }}>Practice Modes</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "18px" }}>

                    {/* Practice Coding (Generic Exam) */}
                    <div
                        className="card"
                        style={{ border: "2px solid var(--primary)", cursor: "pointer", transition: "all 0.3s", padding: "20px", borderRadius: "12px" }}
                        onClick={() => navigate("/practice")}
                    >
                        <h2 style={{ fontSize: "24px", marginBottom: "10px" }}>📝 Coding Practice</h2>
                        <p className="subtle">Run JS/Python/C++ samples quickly</p>
                        <p className="subtle">No session required</p>
                    </div>

                    <div
                        className="card"
                        style={{ border: "2px solid var(--success)", cursor: "pointer", transition: "all 0.3s", padding: "20px", borderRadius: "12px" }}
                        onClick={() => !loading && startSession("pomodoro")}
                    >
                        <h2 style={{ fontSize: "24px", marginBottom: "10px" }}>⏱️ Pomodoro Timer</h2>
                        <p className="subtle">Face Detection Required</p>
                        <p className="subtle">Timer Pauses When Face Missing</p>
                    </div>

                    <div
                        className="card"
                        style={{ border: "2px solid var(--danger)", cursor: "pointer", transition: "all 0.3s", padding: "20px", borderRadius: "12px" }}
                        onClick={() => !loading && startSession("mcq")}
                    >
                        <h2 style={{ fontSize: "24px", marginBottom: "10px" }}>❓ MCQ Test</h2>
                        <p className="subtle">180° Screen Flip Check</p>
                        <p className="subtle">Dual Camera Monitoring</p>
                        <p className="subtle">Voice Detection</p>
                    </div>
                </div>

                <div className="actions" style={{ marginTop: "40px", justifyContent: "center", gap: "12px" }}>
                    <button className="button" style={{ background: "var(--primary)" }} onClick={() => navigate("/enroll")}>
                        👤 Enroll Face Data
                    </button>
                    <button className="button" onClick={() => {
                        localStorage.clear();
                        navigate("/login");
                    }}>Logout</button>
                </div>
            </div>
        </div>
    );
}
