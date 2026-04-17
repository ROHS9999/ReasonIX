import re

def extract_sentences(text):
    text = re.sub(r"-\s+", "", text)
    text = re.sub(r"([a-z])([A-Z])", r"\1 \2", text)

    text = re.sub(r"This article has been accepted.*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"Copyright.*", "", text)

    sentences = re.split(r'(?<=[.!?]) +', text)

    clean_sentences = []

    for s in sentences:
        s = s.strip()

        if len(s) < 80:
            continue

        if not s[0].isupper():
            continue

        if not s.endswith((".", "!", "?")):
            continue

        if re.search(r'\[\d+\]', s):
            continue

        if "et al" in s.lower():
            continue

        if "vol." in s.lower() or "pp." in s.lower():
            continue

        bad_starts = ["and", "but", "however", "to", "in", "on", "for"]
        if any(s.lower().startswith(w + " ") for w in bad_starts):
            continue

        words = s.split()
        capital_words = sum(1 for w in words if w[0].isupper())
        if capital_words / len(words) > 0.6:
            continue

        verbs = ["is", "are", "was", "were", "has", "have", "can", "may"]
        if not any(v in s.lower() for v in verbs):
            continue

        keywords = [
            "improve", "increase", "reduce", "important",
            "challenge", "limitation", "problem", "issue",
            "however", "but", "although", "risk",
            "lack", "difficult", "complexity"
        ]

        if not any(k in s.lower() for k in keywords):
            continue

        clean_sentences.append(s)

    return clean_sentences