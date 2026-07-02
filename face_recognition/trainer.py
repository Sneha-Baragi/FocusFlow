import os
import cv2
import numpy as np
from PIL import Image

recognizer = cv2.face.LBPHFaceRecognizer_create()
path = "dataset"

# Ensure the recognizer directory exists
if not os.path.exists("recognizer"):
    os.makedirs("recognizer")

def get_images_with_id(path):
    images_paths = [os.path.join(path, f) for f in os.listdir(path)]
    faces = []
    ids = []
    for single_image_path in images_paths:
        faceimg = Image.open(single_image_path).convert('L')
        faceNp = np.array(faceimg, np.uint8)
        id = int(os.path.split(single_image_path)[-1].split(".")[1])
        print(id)
        faces.append(faceNp)
        ids.append(id)
        cv2.imshow("Training", faceNp)
        cv2.waitKey(10)
    return np.array(ids), faces

ids, faces = get_images_with_id(path)
recognizer.train(faces, ids)

# Save the trained recognizer data
recognizer.save("recognizer/trainingdata.yml")

cv2.destroyAllWindows()
