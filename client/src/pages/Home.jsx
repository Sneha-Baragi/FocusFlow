// client/src/pages/Home.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { setAuthToken } from "../services/api";

export default function Home() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const navigate = useNavigate();

  async function login() {
    try {
      const { data } = await API.post("/auth/login", {
        email,
        password: pw,
      });

      if (data.ok && data.token) {
        // Save login details
        localStorage.setItem("token", data.token);
        localStorage.setItem("userId", data.user.id);
        setAuthToken(data.token);

        // Start a test session
        const session = await API.post("/session/start", {
          userId: data.user.id,
          testId: "T1",
        });

        navigate(`/exam/${session.data.session._id}`);
      }
    } catch (err) {
      alert("Invalid email or password");
    }
  }

  async function register() {
    try {
      const displayName = name || (email.includes("@") ? email.split("@")[0] : "Student");
      const { data } = await API.post("/auth/register", {
        name: displayName,
        email,
        password: pw,
        role: "student",
      });
      if (data?.ok) {
        await login();
      }
    } catch (err) {
      const raw = err?.response?.data?.message || "Registration failed. Try a different email.";
      const show = /duplicate key/i.test(raw) ? "Email already registered" : raw;
      alert(show);
    }
  }

  return (
    <div className="page">
      <div className="card">
        <div className="title">Login to Start Exam</div>

        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <input className="input" type="text" placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} />

        <div className="actions">
          <button className="button button-primary" onClick={login}>Login & Start Session</button>
          <button className="button" onClick={register}>Register new account</button>
        </div>

        <div style={{ marginTop: 16 }}>
          <button className="button" onClick={() => navigate("/enroll")}>Go to Face Enrollment</button>
        </div>

        <div className="subtle" style={{ marginTop: 16 }}>Use a new email if registration reports it is already registered.</div>
      </div>
    </div>
  );
}
