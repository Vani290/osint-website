from flask import Flask, render_template, request, jsonify
from transformers import pipeline
import requests

app = Flask(__name__)

# === CONFIG ===
SERPAPI_KEY = "7377887a545aec4e6eb217490f8259e2c82b60b1e40893f24bf3711d275e1a7d"
EMAILREP_HEADERS = {
    "Key": "YOUR_EMAILREP_KEY_HERE"  # Optional key; works without it too
}

# === Load Hugging Face Model ===
classifier = pipeline("text-classification", model="unitary/toxic-bert")

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/search", methods=["POST"])
def search():
    data = request.get_json()
    name = data.get("name", "").strip()

    # === SERPAPI Request ===
    serp_query = f"{name} site:linkedin.com OR site:instagram.com OR site:twitter.com"
    serp_params = {
        "engine": "google",
        "q": serp_query,
        "api_key": SERPAPI_KEY
    }

    try:
        serp_response = requests.get("https://serpapi.com/search", params=serp_params)
        serp_data = serp_response.json().get("organic_results", [])
    except Exception as e:
        print("SerpAPI Error:", e)
        serp_data = []

    linkedin, instagram, twitter = "", "", ""

    for result in serp_data:
        link = result.get("link", "")
        if "linkedin.com" in link and not linkedin:
            linkedin = link
        if "instagram.com" in link and not instagram:
            instagram = link
        if "twitter.com" in link and not twitter:
            twitter = link

    # === Email Guess ===
    email = name.lower().replace(" ", ".") + "@gmail.com"

    # === EmailRep Lookup ===
    emailrep_info = {}
    try:
        er_resp = requests.get(f"https://emailrep.io/{email}", headers=EMAILREP_HEADERS)
        if er_resp.status_code == 200:
            emailrep_info = er_resp.json()
        else:
            print("EmailRep Failed:", er_resp.status_code)
    except Exception as e:
        print("EmailRep Error:", e)

    # === Hugging Face Risk Score ===
    mock_bio = f"{name} is an influential person known for bold and sometimes controversial online behavior."
    prediction = classifier(mock_bio)[0]
    hf_score = int(prediction["score"] * 100) if prediction["label"].lower() == "toxic" else int((1 - prediction["score"]) * 100)

    # === EmailRep Leak Score ===
    leak_score = 70 if emailrep_info.get("details", {}).get("leaked") else 30

    # === Final Risk Score (Average)
    final_risk = int((hf_score + leak_score) / 2)

    return jsonify({
        "linkedin": linkedin or "Not found",
        "instagram": instagram or "Not found",
        "twitter": twitter or "Not found",
        "email": email,
        "emailrep": emailrep_info or {"reputation": "Unknown", "details": {}},
        "risk_score": final_risk
    })

if __name__ == "__main__":
    app.run(debug=True)
