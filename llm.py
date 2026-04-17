from groq import Groq
import re

import os

groq_api_key = os.getenv("GROQ_API_KEY")

def parse_response(text):
    relation = "Neutral"
    confidence = 50

    # 🔥 STRICT extraction
    relation_match = re.search(r"Relation:\s*(Contradiction|Agreement|Neutral)", text, re.IGNORECASE)
    if relation_match:
        relation = relation_match.group(1).capitalize()

    confidence_match = re.search(r"Confidence:\s*(\d+)", text)
    if confidence_match:
        confidence = int(confidence_match.group(1))

    return {
        "relation": relation,
        "confidence": confidence,
        "explanation": text.strip()
    }


def check_contradiction(a, b):
    prompt = f"""
Compare the following two statements.

Statement A:
{a}

Statement B:
{b}

Classify their relationship into ONE of these:
- Contradiction → they oppose each other
- Agreement → they support the same idea
- Neutral → they are related but not opposing

Answer STRICTLY in this format:
Relation: Contradiction / Agreement / Neutral
Confidence: number (0-100)
Explanation: short reasoning
"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.0,
        max_tokens=200
    )

    raw_text = response.choices[0].message.content
    return parse_response(raw_text)