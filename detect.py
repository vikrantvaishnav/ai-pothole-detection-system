from flask import Flask, request, jsonify
import requests
import os

app = Flask(__name__)

API_KEY = "StLdl3cJehMPnz1NGMqp"
MODEL_URL = "https://detect.roboflow.com/pothole-clzln/1"

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', '*')
    response.headers.add('Access-Control-Allow-Methods', '*')
    return response


def classify_severity(area):
    if area < 20000:
        return "Low"
    elif area < 50000:
        return "Medium"
    else:
        return "High"


@app.route("/detect", methods=["POST", "OPTIONS"])
def detect():
    if request.method == "OPTIONS":
        return jsonify({"status": "ok"})

    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]
    filepath = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(filepath)

    try:
        with open(filepath, "rb") as f:
            response = requests.post(
                f"{MODEL_URL}?api_key={API_KEY}",
                files={"file": f}
            )

        result = response.json()

    except Exception as e:
        return jsonify({"error": "Roboflow failed", "details": str(e)})

    detections = []

    for pred in result.get("predictions", []):
        conf = pred["confidence"]
        if conf < 0.5:
            continue

        area = pred["width"] * pred["height"]
        severity = classify_severity(area)

        detections.append({
            "confidence": round(conf, 2),
            "severity": severity
        })

    # 🔥 HANDLE NO POTHOLE CASE
    if len(detections) == 0:
        return jsonify({
            "status": "no_pothole",
            "message": "Smooth road detected 😄"
        })

    return jsonify({
        "status": "success",
        "detections": detections
    })


if __name__ == "__main__":
    app.run(debug=True)