from flask import Flask, request, jsonify
import cv2
import numpy as np

# POC: Server-side Object Detection Service (Stub)
# In production, load YOLOv8 model here:
# from ultralytics import YOLO
# model = YOLO("yolov8n.pt")

app = Flask(__name__)

@app.route('/detect', methods=['POST'])
def detect_objects():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400
    
    # Read image
    file = request.files['image']
    npimg = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

    # Inference (Mock for POC)
    # results = model(img)
    # detections = results[0].boxes.data.tolist()
    
    # Mock Response
    detections = [
        {"class": "cell phone", "confidence": 0.95, "bbox": [100, 100, 200, 300]}
    ]

    return jsonify({"detections": detections})

if __name__ == '__main__':
    print("Starting AI Microservice on port 5001...")
    app.run(host='0.0.0.0', port=5001)
