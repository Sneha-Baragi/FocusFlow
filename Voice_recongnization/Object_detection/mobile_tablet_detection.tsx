import React, { useRef, useEffect, useState } from 'react';
import { Camera, Smartphone, Tablet, AlertCircle } from 'lucide-react';

export default function MobileTabletDetector() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [detections, setDetections] = useState([]);
  const [fps, setFps] = useState(0);
  const [modelLoaded, setModelLoaded] = useState(false);

  useEffect(() => {
    let stream = null;
    let animationId = null;
    let model = null;
    let lastTime = performance.now();
    let frameCount = 0;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'environment'
          }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsLoading(false);
        }
      } catch (err) {
        setError('Camera access denied or unavailable');
        setIsLoading(false);
      }
    };

    const loadModel = async () => {
      try {
        const cocoSsd = window.cocoSsd;
        if (!cocoSsd) {
          throw new Error('COCO-SSD not loaded');
        }
        
        model = await cocoSsd.load({
          base: 'mobilenet_v2'
        });
        
        setModelLoaded(true);
        detect();
      } catch (err) {
        setError('Failed to load detection model');
      }
    };

    const detect = async () => {
      if (!model || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (video.readyState === 4) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const predictions = await model.detect(video);
        
        const mobileTabletDetections = predictions.filter(pred => 
          pred.class === 'cell phone' || 
          pred.class === 'laptop' ||
          pred.class === 'book' // tablets often detected as books
        ).map(pred => {
          let deviceType = 'unknown';
          if (pred.class === 'cell phone') {
            deviceType = 'mobile';
          } else if (pred.class === 'laptop') {
            const width = pred.bbox[2];
            const height = pred.bbox[3];
            const aspectRatio = width / height;
            
            if (aspectRatio > 1.2 && aspectRatio < 1.8) {
              deviceType = 'tablet';
            }
          } else if (pred.class === 'book') {
            const width = pred.bbox[2];
            const height = pred.bbox[3];
            const aspectRatio = width / height;
            
            if (aspectRatio > 0.6 && aspectRatio < 1.4) {
              deviceType = 'tablet';
            }
          }
          
          return {
            ...pred,
            deviceType
          };
        }).filter(det => det.deviceType !== 'unknown');

        setDetections(mobileTabletDetections);

        mobileTabletDetections.forEach(prediction => {
          const [x, y, width, height] = prediction.bbox;
          
          const color = prediction.deviceType === 'mobile' ? '#10b981' : '#3b82f6';
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, width, height);

          ctx.fillStyle = color;
          ctx.fillRect(x, y - 30, width, 30);

          ctx.fillStyle = '#ffffff';
          ctx.font = '16px Arial';
          const label = `${prediction.deviceType.toUpperCase()} ${Math.round(prediction.score * 100)}%`;
          ctx.fillText(label, x + 5, y - 10);
        });

        frameCount++;
        const currentTime = performance.now();
        if (currentTime - lastTime >= 1000) {
          setFps(frameCount);
          frameCount = 0;
          lastTime = currentTime;
        }
      }

      animationId = requestAnimationFrame(detect);
    };

    startCamera();
    
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.11.0';
    script.onload = () => {
      const cocoScript = document.createElement('script');
      cocoScript.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.2';
      cocoScript.onload = loadModel;
      document.body.appendChild(cocoScript);
    };
    document.body.appendChild(script);

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Camera className="w-8 h-8 text-white" />
                <h1 className="text-2xl font-bold text-white">
                  Mobile & Tablet Detection System
                </h1>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <span className="text-white font-semibold">{fps} FPS</span>
                </div>
                {modelLoaded && (
                  <div className="bg-green-500 px-4 py-2 rounded-lg">
                    <span className="text-white font-semibold">Model Ready</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <span className="text-red-700 font-medium">{error}</span>
                </div>
              </div>
            )}

            <div className="relative bg-black rounded-xl overflow-hidden mb-6">
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                  <div className="text-white text-xl">Loading camera...</div>
                </div>
              )}
              <video
                ref={videoRef}
                className="w-full h-auto"
                autoPlay
                playsInline
                muted
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border-2 border-green-200">
                <div className="flex items-center gap-3 mb-3">
                  <Smartphone className="w-6 h-6 text-green-600" />
                  <h3 className="text-lg font-bold text-green-900">Mobile Devices</h3>
                </div>
                <div className="text-3xl font-bold text-green-700">
                  {detections.filter(d => d.deviceType === 'mobile').length}
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border-2 border-blue-200">
                <div className="flex items-center gap-3 mb-3">
                  <Tablet className="w-6 h-6 text-blue-600" />
                  <h3 className="text-lg font-bold text-blue-900">Tablets</h3>
                </div>
                <div className="text-3xl font-bold text-blue-700">
                  {detections.filter(d => d.deviceType === 'tablet').length}
                </div>
              </div>
            </div>

            {detections.length > 0 && (
              <div className="mt-6 bg-slate-50 p-4 rounded-xl">
                <h3 className="font-bold text-slate-900 mb-3">Detection Details</h3>
                <div className="space-y-2">
                  {detections.map((det, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg">
                      <span className="font-medium text-slate-700">
                        {det.deviceType === 'mobile' ? '📱' : '📲'} {det.deviceType.toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-slate-600">
                        Confidence: {Math.round(det.score * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}