import cv2
import numpy as np
import sqlite3

def initialize_db():
    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    # Create the STUDENTS table if it doesn't exist
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS STUDENTS (
            ID INTEGER PRIMARY KEY,
            NAME TEXT NOT NULL,
            AGE INTEGER NOT NULL
        )
    ''')

    conn.commit()
    conn.close()

# Initialize the database and create the table
initialize_db()

facedetect = cv2.CascadeClassifier("haarcascade_frontalface_default.xml")
cam = cv2.VideoCapture(0)


def insertorupdate(id, name, age):
    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()  # Always use cursor for executing SQL queries

    # Check if the record already exists
    cursor.execute("SELECT * FROM STUDENTS WHERE ID=?", (id,))
    isRecordExist = cursor.fetchone()

    if isRecordExist:
        # Update the record if it exists
        cursor.execute("UPDATE STUDENTS SET NAME=? WHERE ID=?", (name, id))
        cursor.execute("UPDATE STUDENTS SET AGE=? WHERE ID=?", (age, id))
    else:
        # Insert a new record if it doesn't exist
        cursor.execute("INSERT INTO STUDENTS(ID, NAME, AGE) VALUES(?, ?, ?)", (id, name, age))

    # Commit changes and close the connection
    conn.commit()
    conn.close()


id = input('Enter the ID:')
name = input('Enter the user name:')
age = input('Enter ur age:')

insertorupdate(id, name, age)

sampleno = 0
while(True):
    ret, img = cam.read()
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)  # Corrected typo
    faces = facedetect.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        sampleno += 1
        # Save the captured face image
        cv2.imwrite("dataset/user." + str(id) + "." + str(sampleno) + ".jpg", gray[y:y + h, x:x + w])
        cv2.rectangle(img, (x, y), (x + w, y + h), (0, 255, 0), 2)
        cv2.waitKey(100)

    # Display the frame with face rectangle
    cv2.imshow("face", img)
    cv2.waitKey(1)

    if sampleno > 50:  # Capture 20 samples
        break

# Release the camera and close the window
cam.release()
cv2.destroyAllWindows()
