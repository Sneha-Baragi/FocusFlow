import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

export default function Practice() {
  const [lang, setLang] = useState("javascript");
  const [code, setCode] = useState("function solve() {\n  return 'Hello World';\n}\nconsole.log(solve());");
  const [output, setOutput] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const userId = localStorage.getItem("userId");
  const navigate = useNavigate();

  function run() {
    if (lang === "javascript") {
      const logs = [];
      const originalLog = console.log;
      console.log = function (...args) { logs.push(args.join(" ")); };
      try {
        new Function(code)();
        setOutput(logs.join("\n") || ""); 
      } catch (e) {
        setOutput(String(e));
      } finally {
        console.log = originalLog;
      }
      return;
    }
    if (lang === "python") {
      const prints = [];
      const regex = /print\((['"`])(.*?)\1\)/g;
      let m;
      while ((m = regex.exec(code)) !== null) prints.push(m[2]);
      const out = prints.length ? prints.join("\n") : (code.toLowerCase().includes("hello world") ? "Hello World" : "");
      setOutput(out || ""); 
      return;
    }
    // cpp
    const couts = [];
    const regex = /(?:std::)?cout\s*<<\s*\"([^\"]*)\"/g;
    let m;
    while ((m = regex.exec(code)) !== null) couts.push(m[1]);
    const out = couts.length ? couts.join("\n") : (code.toLowerCase().includes("hello world") ? "Hello World" : "");
    setOutput(out || "");
  }

  function setTemplate(next) {
    setLang(next);
    if (next === "javascript") {
      setCode("function solve() {\n  return 'Hello World';\n}\nconsole.log(solve());");
    } else if (next === "python") {
      setCode("def solve():\n    return 'Hello World'\n\nprint(solve())");
    } else {
      setCode("#include <iostream>\nusing namespace std;\nstring solve(){ return \"Hello World\"; }\nint main(){ cout << solve(); return 0; }");
    }
  }

  useEffect(() => {
    async function startPractice() {
      try {
        if (!userId) return;
        const { data } = await API.post("/session/start", {
          userId,
          testId: `PRACTICE-${Date.now()}`,
          type: "exam"
        });
        if (data.ok && data.session?._id) setSessionId(data.session._id);
      } catch (e) {
        // keep practice local if session fails
      }
    }
    startPractice();
  }, [userId]);

  async function submitCode() {
    try {
      if (sessionId) {
        await API.post("/monitor/event", {
          userId,
          sessionId,
          type: "CODE_SUBMITTED",
          meta: { language: lang, code }
        });
        await API.post(`/session/${sessionId}/finish`, {
          meta: { language: lang, code }
        });
      }
      navigate("/student/dashboard");
    } catch (e) {
      navigate("/student/dashboard");
    }
  }

  return (
    <div className="page">
      <div className="card wide-card" style={{ maxWidth: '1100px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: 10 }}>
          <button className="button" onClick={run} style={{ background: 'var(--success)' }}>▶ Run Code</button>
          <div style={{ flex: 1 }}></div>
          <button className="button button-primary" onClick={submitCode} style={{ background: '#ef4444' }}>🛑 Submit Code</button>
        </div>
        <textarea
          className="editor"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{
            width: '100%',
            minHeight: '320px',
            background: '#1e1e1e',
            color: '#e2e8f0',
            fontFamily: 'monospace',
            fontSize: '14px',
            padding: '12px',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            lineHeight: '1.5',
            resize: 'vertical'
          }}
        />
        <div style={{ height: '180px', marginTop: '12px', background: '#0f172a', padding: '10px', borderRadius: '6px', fontFamily: 'monospace' }}>
          <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '5px' }}>CONSOLE OUTPUT</div>
          <pre style={{ margin: 0, color: '#e2e8f0' }}>{output}</pre>
        </div>
      </div>
    </div>
  );
}
