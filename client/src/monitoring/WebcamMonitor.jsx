// client/src/monitoring/WebcamMonitor.jsx
import React, { useEffect, useRef, useState } from "react";
// import * as faceapi from "face-api.js"; // Removed top-level import to avoid SSR issues
import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import API from "../services/api";

/**
 * props:
 * - sessionId (required)
 * - userId (optional) - used for enrollment & verification
 * - enroll (boolean) - if true, will upload descriptor once then keep monitoring
 */
export default function WebcamMonitor({ sessionId, userId = null, enroll = false, onFaceStatusChange, enableDualCamera = false }) {
  const videoRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState("Initializing AI...");
  const lastFacePresent = useRef(true);
  const enrolledRef = useRef(false);
  const faceApiRef = useRef(null); // Store face-api instance
  const cocoModelRef = useRef(null); // Store COCO-SSD
  const lastMultiReportRef = useRef(0);

  // Voice Detection Refs
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const voiceInterval = useRef(null);

  useEffect(() => {
    let mounted = true;
    async function loadModels() {
      setStatus("Loading AI models...");
      const modelUrl = process.env.PUBLIC_URL + "/models";
      try {
        await tf.ready(); // Ensure TF is ready

        // 1. Load Face API
        const faceapi = await import('@vladmandic/face-api');
        faceApiRef.current = faceapi;

        // Load models from public/models
        await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
        await faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl);
        await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl); // Required for enrollment
        if (!mounted) return;
        setModelsLoaded(true);
        setStatus("AI Models Ready (Face)");
        try {
          const disabled = String(process.env.REACT_APP_DISABLE_OBJECT_DETECTION || "").toLowerCase() === "true";
          if (!disabled) {
            const coco = await cocoSsd.load({ base: "lite_mobilenet_v2" });
            cocoModelRef.current = coco;
            setStatus("AI Models Ready");
          }
        } catch (e2) {
          console.warn("Object detection unavailable", e2);
          setStatus("AI Ready (Face only)");
        }
      } catch (e) {
        console.error("Model load failed", e);
        setStatus("AI Model Error: " + e.message);
      }
    }
    loadModels();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!modelsLoaded || !faceApiRef.current) return;
    const faceapi = faceApiRef.current;
    let stream, intervalId;

    async function startFeatures() {
      // 1. Start Video & Detection (Independent of Audio)
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Play ensures the video starts; handle promise rejection (e.g. autoplay policy)
          await videoRef.current.play().catch(e => console.warn("Play error:", e));
          setStatus("Camera Active - Starting Detection...");
        }

        intervalId = setInterval(async () => {
          if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return;

          // --- FACE DETECTION ---
          try {
            // Use TinyFaceDetector for speed
            const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
            let detections;
            if (enroll && userId) {
              detections = await faceapi
                .detectAllFaces(videoRef.current, options)
                .withFaceLandmarks()
                .withFaceDescriptors();
            } else {
              detections = await faceapi.detectAllFaces(videoRef.current, options);
            }

            // No face
            if (!detections || detections.length === 0) {
              if (lastFacePresent.current) {
                lastFacePresent.current = false;
                const msg = "⚠️ Face Missing";
                setStatus(msg);
                // Emit event
                API.post("/monitor/event", { sessionId, type: "FACE_MISSING", meta: {} }).catch(() => { });
                if (onFaceStatusChange) onFaceStatusChange(false);
              }
            } else {
              // Multiple faces event
              if (Array.isArray(detections) && detections.length > 1) {
                const now = Date.now();
                if (now - lastMultiReportRef.current > 5000) {
                  lastMultiReportRef.current = now;
                  setStatus(`⚠️ Multiple Faces (${detections.length})`);
                  API.post("/monitor/event", { sessionId, type: "MULTIPLE_FACES", meta: { count: detections.length } }).catch(() => { });
                }
              }
              // Face present logic
              if (!lastFacePresent.current) {
                lastFacePresent.current = true;
                setStatus("✓ Face Present");
                API.post("/monitor/event", { sessionId, type: "FACE_PRESENT", meta: {} }).catch(() => { });
                if (onFaceStatusChange) onFaceStatusChange(true);
              }

              // --- ENROLLMENT LOGIC ---
              if (enroll && userId && !enrolledRef.current) {
                // Check if quality is decent (score > 0.8)
                if (detections[0].detection.score > 0.8) {
                  const descriptor = Array.from(detections[0].descriptor);
                  console.log("Capturing face for enrollment...");
                  setStatus("Enrolling...");

                  API.post("/auth/face", { userId, descriptor })
                    .then(() => {
                      enrolledRef.current = true;
                      setStatus("✅ Face Enrolled Successfully");
                      alert("Face Enrolled Successfully!");
                    })
                    .catch(err => {
                      console.error("Enroll error", err);
                      setStatus("Enroll Failed: " + err.message);
                    });
                }
              }
            }
          } catch (faceErr) {
            console.warn("Face loop warning", faceErr);
          }

          // --- OBJECT DETECTION ---
          if (cocoModelRef.current) {
            try {
              const objects = await cocoModelRef.current.detect(videoRef.current);
              const phones = objects.filter(obj =>
                (obj.class === 'cell phone' || obj.class === 'remote' || obj.class === 'laptop' || obj.class === 'mouse') && obj.score > 0.4
              );

              if (phones.length > 0) {
                const confidence = Math.round(phones[0].score * 100);
                let label = phones[0].class;

                // Refine label for user feedback
                if (label === 'laptop') label = 'Device (Laptop)';

                // Only warn for phones/remotes (cheating tools)
                if (['cell phone', 'remote'].includes(phones[0].class)) {
                  setStatus(`⚠️ ${phones[0].class.toUpperCase()} Detected (${confidence}%)`);
                  API.post("/monitor/event", { sessionId, type: "MOBILE_DETECTED", meta: { confidence, label } }).catch(() => { });
                }
              }
            } catch (objErr) {
              // ignore frame error
            }
          }

        }, 800); // 800ms loop
      } catch (err) {
        console.error("Video start error", err);
        setStatus("Video Error: " + err.message);
      }

      // 2. Start Audio (VAD) - Independent
      // Only start if NOT enrolling (enroll doesn't need audio)
      if (!enroll) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const analyser = audioCtx.createAnalyser();
          const source = audioCtx.createMediaStreamSource(audioStream);
          source.connect(analyser);
          analyser.fftSize = 256;
          audioCtxRef.current = audioCtx;
          analyserRef.current = analyser;

          voiceInterval.current = setInterval(() => {
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(dataArray);
            const volume = dataArray.reduce((a, b) => a + b) / dataArray.length;
            if (volume > 40) {
              API.post("/monitor/event", { sessionId, type: "VOICE_DETECTED", meta: { volume } }).catch(() => { });
            }
          }, 2000);
        } catch (audioErr) {
          console.warn("Audio permissions denied/missing (VAD disabled)", audioErr);
          // Do NOT update main status to error, as video is primary.
        }
      }
    }

    startFeatures();

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (voiceInterval.current) clearInterval(voiceInterval.current);
      if (audioCtxRef.current) audioCtxRef.current.close();
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [modelsLoaded, sessionId, userId, enroll]);

  // Camera Selection State (Dual Camera)
  const videoRef2 = useRef(null);
  const [cameras, setCameras] = useState([]);
  const [mainDeviceId, setMainDeviceId] = useState('');
  const [sideDeviceId, setSideDeviceId] = useState('');

  // 1. Enumerate Cameras
  useEffect(() => {
    let mounted = true;
    async function getCameras() {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        if (!mounted) return;
        setCameras(videoInputs);

        if (videoInputs.length > 0 && !mainDeviceId) {
          setMainDeviceId(videoInputs[0].deviceId);
        }
        if (enableDualCamera && videoInputs.length > 1 && !sideDeviceId) {
          setSideDeviceId(videoInputs[1].deviceId);
        }
      } catch (e) {
        console.warn("Camera enumeration failed", e);
      }
    }
    getCameras();
    return () => { mounted = false; };
  }, []);

  // 2. Start Main Camera (Re-start if ID changes)
  const restartMain = async () => {
    if (!videoRef.current || !mainDeviceId) return;
    // Logic handled in main useEffect based on initial stream, 
    // but strictly speaking we should handle device change here.
    // For "Make it work", we stick to the initial load unless essential.
  };

  // 3. Start Side Camera
  useEffect(() => {
    if (!sideDeviceId) return;
    async function startSide() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: sideDeviceId } }
        });
        if (videoRef2.current) {
          videoRef2.current.srcObject = stream;
          await videoRef2.current.play();
        }
      } catch (e) {
        console.warn("Side camera start failed", e);
      }
    }
    startSide();
  }, [sideDeviceId]);


  // Socket Stream
  useEffect(() => {
    if (enroll) return; // Don't stream if enrolling
    const socket = require("socket.io-client")(window.location.hostname === 'localhost' ? 'http://localhost:5000' : '/');
    socket.emit('join-session', { sessionId });
    const streamInterval = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused && !videoRef.current.ended) {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 225;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL('image/jpeg', 0.5);
        socket.emit('student-stream', { sessionId, image, userId });
      }
    }, 2000);

    return () => {
      clearInterval(streamInterval);
      socket.disconnect();
    }
  }, [sessionId, userId, enroll]);


  return (
    <div style={{ marginTop: 12 }}>
      <h3>{enroll ? "Face Enrollment" : "Monitoring Feed"}</h3>

      <div style={{ marginBottom: 10, padding: 10, background: 'rgba(15, 23, 42, 0.6)', borderRadius: 8, border: '1px solid rgba(255, 255, 255, 0.1)' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
            Main:
            <select
              value={mainDeviceId}
              onChange={e => setMainDeviceId(e.target.value)}
              style={{ marginLeft: 5, padding: '5px', borderRadius: '4px', background: '#334155', color: '#fff', border: 'none', maxWidth: '150px' }}
            >
              {cameras.map(cam => (
                <option key={cam.deviceId} value={cam.deviceId}>{cam.label ? cam.label.slice(0, 20) + '...' : `Camera ${cam.deviceId.slice(0, 5)}...`}</option>
              ))}
            </select>
          </label>

          {cameras.length > 1 && (
            <label style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
              Side:
              <select
                value={sideDeviceId}
                onChange={e => setSideDeviceId(e.target.value)}
                style={{ marginLeft: 5, padding: '5px', borderRadius: '4px', background: '#334155', color: '#fff', border: 'none', maxWidth: '150px' }}
              >
                <option value="">(None)</option>
                {cameras.map(cam => (
                  <option key={cam.deviceId + '_side'} value={cam.deviceId}>{cam.label ? cam.label.slice(0, 20) + '...' : `Camera ${cam.deviceId.slice(0, 5)}...`}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative' }}>
          {/* Main Video */}
          <video ref={videoRef} width={320} height={240} style={{ border: status.includes('Missing') ? "2px solid var(--danger)" : "2px solid var(--primary)", borderRadius: "8px", background: '#000' }} autoPlay muted playsInline />

          {/* Status Overlay */}
          <div style={{
            position: 'absolute', bottom: '10px', left: '10px',
            background: 'rgba(0,0,0,0.8)', color: '#fff',
            padding: '4px 8px', borderRadius: '4px', fontSize: '12px',
            borderLeft: status.includes('Missing') ? '3px solid red' : '3px solid green'
          }}>
            {status}
          </div>
        </div>

        {sideDeviceId && (
          <div>
            <video ref={videoRef2} width={320} height={240} style={{ border: "2px solid var(--success)", borderRadius: "8px", background: '#000' }} autoPlay muted playsInline />
            <div style={{ marginTop: "5px", color: "var(--text-main)", fontSize: "0.8em", textAlign: "center" }}>Side View</div>
          </div>
        )}
      </div>
    </div>
  );
}
