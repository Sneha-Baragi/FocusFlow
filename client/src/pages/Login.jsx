import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { setAuthToken } from "../services/api";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isRegistering, setIsRegistering] = useState(false);
    const [name, setName] = useState("");
    const [role, setRole] = useState("student");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            let endpoint = isRegistering ? "/auth/register" : "/auth/login";
            let payload = { email, password };
            if (isRegistering) {
                payload.name = name || email.split("@")[0];
                payload.role = role;
            }

            const { data } = await API.post(endpoint, payload);

            if (data.ok) {
                if (isRegistering) {
                    // Auto login after register
                    const loginRes = await API.post("/auth/login", { email, password });
                    handleLoginSuccess(loginRes.data);
                } else {
                    handleLoginSuccess(data);
                }
            }
        } catch (err) {
            alert(err.response?.data?.message || "Authentication failed");
        } finally {
            setLoading(false);
        }
    }

    function handleLoginSuccess(data) {
        // Validate user ID is a proper MongoDB ObjectId
        const userId = data.user.id;
        if (!userId || userId === 'offline_student_id' || userId === 'offline_admin_id' || 
            (typeof userId === 'string' && !userId.match(/^[0-9a-fA-F]{24}$/))) {
            console.error("Invalid user ID received from server:", userId);
            alert("Login failed: Invalid user data. Please try again.");
            return;
        }
        
        // Clear any old invalid data
        localStorage.clear();
        
        // Store new valid data
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("userId", userId);
        setAuthToken(data.token);
        
        console.log("Login successful, user ID:", userId);

        if (data.user.role === "teacher") {
            navigate("/teacher/dashboard");
        } else {
            navigate("/student/dashboard");
        }
    }

    return (
        <div className="page">
            <div className="card">
                <h1 className="title">{isRegistering ? "Create Account" : "FocusFlow Login"}</h1>
                <p className="subtle" style={{ marginBottom: "24px" }}>
                    {isRegistering ? "Sign up to get started" : "Enter your credentials to continue"}
                </p>
                <form onSubmit={handleSubmit}>
                    {isRegistering && (
                        <>
                            <input
                                className="input"
                                type="text"
                                placeholder="Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <select
                                className="input"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                required
                            >
                                <option value="student">Student</option>
                                <option value="teacher">Teacher</option>
                            </select>
                        </>
                    )}
                    <input
                        className="input"
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <input
                        className="input"
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="actions">
                        <button type="submit" className="button button-primary" disabled={loading}>
                            {loading ? "Processing..." : isRegistering ? "Sign Up" : "Login"}
                        </button>
                        <button
                            type="button"
                            className="button"
                            onClick={() => setIsRegistering(!isRegistering)}
                            disabled={loading}
                        >
                            {isRegistering ? "Back to Login" : "Need an Account?"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
