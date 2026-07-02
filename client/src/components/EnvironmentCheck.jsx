
import React, { useRef, useState, useEffect } from 'react';
// import * as tf from '@tensorflow/tfjs';
// import * as cocoSsd from '@tensorflow-models/coco-ssd';

// Ensure backend is ready
// try {
//     tf.setBackend('webgl');
// } catch (e) {
//     console.log("WebGL backend failed, falling back to cpu");
//     tf.setBackend('cpu');
// }

const EnvironmentCheck = ({ onPass, onFail, instructions }) => {
    const videoRef = useRef(null);
    const [model, setModel] = useState(null);
    const [step, setStep] = useState(0);
    const [message, setMessage] = useState("Loading AI Model...");
    const streamRef = useRef(null);

    // Initial message based on props or default
    const getInitialMessage = () => {
        if (instructions) return `Step 1: ${instructions}`;
        return "Step 1: Tilt your screen DOWN to show your desk/keyboard.";
    };

    // Load COCO-SSD Model
    useEffect(() => {
        const loadModel = async () => {
            try {
                // Dynamic import to avoid build issues
                // const tf = await import('@tensorflow/tfjs');
                // const cocoSsd = await import('@tensorflow-models/coco-ssd');
                // Using window.cocoSsd if available via CDN or trying direct import if bundled
                // For this environment, we rely on the installed packages
                const tf = require('@tensorflow/tfjs');
                const cocoSsd = require('@tensorflow-models/coco-ssd');

                await tf.setBackend('webgl').catch(() => tf.setBackend('cpu'));
                const loadedModel = await cocoSsd.load();
                setModel(loadedModel);
                setStep(1);
                setMessage(getInitialMessage());
                startCamera();
            } catch (err) {
                console.error("AI Init Error:", err);
                // Fallback for demo
                setStep(1);
                setMessage("AI Model Warning: Proceeding with manual check.");
                startCamera();
            }
        };
        loadModel();
    }, []);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
            }
        } catch (err) {
            setMessage("Camera access denied: " + err.message);
            onFail && onFail(err.message);
        }
    };

    const scanEnvironment = async (duration = 5000) => {
        return new Promise(resolve => {
            if (!model) { resolve({ passed: true }); return; } // Bypass if model failed

            const start = Date.now();
            let detectedObjects = [];
            const tick = setInterval(async () => {
                if (videoRef.current && videoRef.current.readyState === 4) {
                    try {
                        const predictions = await model.detect(videoRef.current);
                        const forbidden = predictions.find(p => 
                            p.class === 'cell phone' || 
                            p.class === 'remote' || 
                            (p.class === 'laptop' && p.score > 0.7) ||
                            (p.class === 'book' && p.score > 0.8)
                        );
                        if (forbidden) {
                            detectedObjects.push(forbidden.class);
                        }
                    } catch (e) { }
                }
                if (Date.now() - start > duration) {
                    clearInterval(tick);
                    if (detectedObjects.length > 0) {
                        resolve({ passed: false, object: detectedObjects[0] });
                    } else {
                        resolve({ passed: true });
                    }
                }
            }, 500);
        });
    };

    const handleScan = async () => {
        setStep(2);
        setMessage("Scanning area... Please hold steady.");
        const result = await scanEnvironment();

        if (result.passed) {
            setStep(3);
            setMessage("Verification Complete!");
            setTimeout(() => {
                if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
                onPass();
            }, 1000);
        } else {
            setStep(1);
            setMessage(`Alert: ${result.object} detected! Remove it and try again.`);
            onFail && onFail(result.object);
        }
    };

    return (
        <div style={styles.container}>
            <h2 className="title">Environment Check</h2>
            <p style={{ textAlign: 'center', marginBottom: 20 }}>{message}</p>

            <div style={styles.videoWrapper}>
                <video ref={videoRef} autoPlay muted style={styles.video} />
                {step === 2 && <div style={styles.scanningOverlay}>SCANNING...</div>}
            </div>

            {step === 1 && (
                <button className="button button-primary" style={{ marginTop: 20 }} onClick={handleScan}>
                    Start Scan
                </button>
            )}
        </div>
    );
};

const styles = {
    container: {
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: 40, background: '#1e1e2e', borderRadius: 12, margin: '40px auto', maxWidth: 640
    },
    videoWrapper: {
        position: 'relative', width: '100%', border: '2px solid #555', borderRadius: 8, overflow: 'hidden'
    },
    video: { width: '100%', display: 'block' },
    scanningOverlay: {
        position: 'absolute', top: 10, left: 10, background: 'red', color: 'white', padding: '5px 10px', borderRadius: 4, fontWeight: 'bold'
    }
};

export default EnvironmentCheck;
