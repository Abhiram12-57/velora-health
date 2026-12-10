import difflib
import json
import re
from pathlib import Path
from typing import Dict, List, Optional

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
KNOWLEDGE_FILE = DATA_DIR / "medical_knowledge.json"
HOSPITAL_FILE = DATA_DIR / "hospital_directory.json"

_KNOWLEDGE_CACHE: Optional[List[Dict]] = None
_HOSPITAL_CACHE: Optional[List[Dict]] = None


def load_knowledge_base() -> List[Dict]:
    global _KNOWLEDGE_CACHE
    if _KNOWLEDGE_CACHE is None:
        if KNOWLEDGE_FILE.exists():
            with open(KNOWLEDGE_FILE, "r", encoding="utf-8") as f:
                _KNOWLEDGE_CACHE = json.load(f)
        else:
            _KNOWLEDGE_CACHE = []
    return _KNOWLEDGE_CACHE


def load_hospital_directory() -> List[Dict]:
    global _HOSPITAL_CACHE
    if _HOSPITAL_CACHE is None:
        if HOSPITAL_FILE.exists():
            with open(HOSPITAL_FILE, "r", encoding="utf-8") as f:
                _HOSPITAL_CACHE = json.load(f)
        else:
            _HOSPITAL_CACHE = []
    return _HOSPITAL_CACHE


def normalize_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _fuzzy_match_score(word1: str, word2: str) -> float:
    """Calculate string similarity ratio between two words."""
    if not word1 or not word2:
        return 0.0
    if word1 == word2:
        return 1.0
    return difflib.SequenceMatcher(None, word1, word2).ratio()


def get_matching_hospitals(user_query: str, max_results: int = 3) -> List[Dict]:
    """Finds top hospital centers matching a medical query, symptom, or specialty."""
    hospitals = load_hospital_directory()
    norm_query = normalize_text(user_query)

    if not norm_query or not hospitals:
        return hospitals[:max_results]

    scored = []
    for hosp in hospitals:
        score = 0
        hosp_name_norm = normalize_text(hosp.get("name", ""))
        if hosp_name_norm in norm_query:
            score += 30

        for spec in hosp.get("specialties_covered", []):
            spec_norm = normalize_text(spec)
            if spec_norm and spec_norm in norm_query:
                score += 15
            elif any(w in spec_norm for w in norm_query.split() if len(w) >= 3):
                score += 8

        for fam in hosp.get("famous_for", []):
            fam_norm = normalize_text(fam)
            if any(w in fam_norm for w in norm_query.split() if len(w) >= 4):
                score += 10

        scored.append((score, hosp))

    scored.sort(key=lambda x: x[0], reverse=True)
    results = [h for s, h in scored if s > 0]
    if not results:
        results = hospitals[:max_results]
    return results[:max_results]


def search_knowledge_base(user_query: str) -> Optional[Dict]:
    knowledge = load_knowledge_base()
    norm_query = normalize_text(user_query)

    if not norm_query:
        return None

    query_tokens = [w for w in norm_query.split() if len(w) >= 2]
    if not query_tokens:
        return None

    best_match = None
    best_score = 0

    for entry in knowledge:
        score = 0
        topic_norm = normalize_text(entry.get("topic", ""))
        topic_tokens = topic_norm.split()
        entry_keywords = [normalize_text(kw) for kw in entry.get("keywords", []) if kw]

        # 1. Exact Topic phrase in query
        if topic_norm and topic_norm in norm_query:
            score += 40

        # 2. Topic tokens overlap or fuzzy match
        for q_tok in query_tokens:
            for t_tok in topic_tokens:
                if q_tok == t_tok:
                    score += 20
                elif len(q_tok) >= 4 and len(t_tok) >= 4 and _fuzzy_match_score(q_tok, t_tok) >= 0.75:
                    score += 15

        # 3. Exact keyword match
        for kw in entry_keywords:
            if kw and kw in norm_query:
                score += 25
            else:
                kw_tokens = kw.split()
                for q_tok in query_tokens:
                    for k_tok in kw_tokens:
                        if q_tok == k_tok and len(q_tok) >= 3:
                            score += 12
                        elif len(q_tok) >= 4 and len(k_tok) >= 4 and _fuzzy_match_score(q_tok, k_tok) >= 0.75:
                            score += 10

        if score > best_score:
            best_score = score
            best_match = entry

    if best_match and best_score >= 10:
        return format_knowledge_entry(best_match, user_query)

    return None


def format_knowledge_entry(entry: Dict, user_query: str = "") -> Dict:
    topic = entry.get("topic", "Health Information")
    overview = entry.get("overview", "")
    causes = entry.get("common_causes", [])
    self_care = entry.get("self_care", [])
    seek_help = entry.get("when_to_seek_medical_help", [])
    warning_signs = entry.get("emergency_warning_signs", [])
    questions = entry.get("questions_for_doctor", [])

    lines = [f"### Overview: {topic}\n{overview}\n"]

    if causes:
        lines.append("### Possible Common Causes")
        lines.extend([f"• {c}" for c in causes])
        lines.append("")

    if self_care:
        lines.append("### General Self-Care & Supportive Steps")
        lines.extend([f"• {s}" for s in self_care])
        lines.append("")

    if seek_help:
        lines.append("### When to Seek Medical Evaluation")
        lines.extend([f"• {h}" for h in seek_help])
        lines.append("")

    if warning_signs:
        lines.append("### Emergency Warning Signs")
        lines.extend([f"• {w}" for w in warning_signs])
        lines.append("")

    if questions:
        lines.append("### Questions to Discuss With Your Doctor")
        lines.extend([f"• {q}" for q in questions])
        lines.append("")

    # Attach verified Top Hospital Centers & Specialists (Apollo, AIG, Star, Yashoda)
    matching_hospitals = get_matching_hospitals(user_query or topic, max_results=3)
    if matching_hospitals:
        lines.append("### Top Recommended Hospital Centers & Renowned Specialists")
        for hosp in matching_hospitals:
            name = hosp.get("name")
            rating = hosp.get("rating")
            location = hosp.get("location")
            famous = ", ".join(hosp.get("famous_for", [])[:3])
            lines.append(f"**[Hospital Center] {name}** (Rating: {rating})")
            lines.append(f"• **Location:** {location}")
            lines.append(f"• **Specialty Center:** {famous}")
            
            specialists = hosp.get("renowned_specialists", [])
            if specialists:
                lines.append("• **Key Specialists & Surgeons:**")
                for doc in specialists[:2]:
                    doc_name = doc.get("name")
                    doc_desig = doc.get("designation")
                    doc_exp = doc.get("experience")
                    doc_spec = doc.get("specialty")
                    lines.append(f"  - **{doc_name}** — {doc_desig} ({doc_exp}) | *Focus: {doc_spec}*")
            lines.append("")


    text = "\n".join(lines)
    disclaimer = (
        "Velora Health Knowledge Base — Educational information only. "
        "Does not constitute medical advice or diagnosis. Always consult a qualified healthcare provider."
    )

    return {
        "text": text,
        "disclaimer": disclaimer,
        "source": "Velora Health Knowledge Base",
        "topic": topic,
    }


def query_document_locally(document_text: str, question: str) -> str:
    """Local, offline document Q&A engine using text matching & medical pattern extraction."""
    if not document_text or not document_text.strip():
        return "That information is not mentioned in this document."

    norm_q = normalize_text(question)
    lines = [line.strip() for line in document_text.splitlines() if line.strip()]

    # Specific test for Hemoglobin
    if "hemoglobin" in norm_q or "hb" in norm_q.split():
        # Match lines containing hemoglobin / hb and numbers
        for line in lines:
            if re.search(r"\b(hemoglobin|hb)\b", line, re.IGNORECASE):
                # Extract number with optional units
                num_match = re.search(r"\b(\d+(?:\.\d+)?\s*(?:g/dL|g/L|%)?)\b", line, re.IGNORECASE)
                if num_match:
                    return f"Based on this document, your hemoglobin level is {line}."
                return f"Based on this document, the hemoglobin entry states: {line}."

    # Specific test for glucose / HbA1c / sugar
    if any(k in norm_q for k in ["hba1c", "glucose", "blood sugar", "fasting sugar"]):
        for line in lines:
            if any(k in line.lower() for k in ["hba1c", "glucose", "sugar"]):
                return f"Based on this document: {line}."

    # Specific query for medications
    if any(k in norm_q for k in ["medication", "medicine", "drug", "prescription"]):
        med_lines = []
        for line in lines:
            if any(m in line.lower() for m in ["tab", "cap", "mg", "ml", "daily", "twice", "dosage", "prescribed", "medication", "syrup"]):
                med_lines.append(line)
        if med_lines:
            return "### Medications Mentioned in Document:\n" + "\n".join([f"• {m}" for m in med_lines[:8]])
        return "That information is not mentioned in this document."

    # Specific query for summary / explain
    if any(k in norm_q for k in ["summarize", "summary", "explain this report", "overview"]):
        preview_lines = lines[:10]
        return "### Document Overview:\n" + "\n".join([f"• {p}" for p in preview_lines])

    # Questions to ask doctor based on document
    if "ask my doctor" in norm_q or "questions for doctor" in norm_q:
        return (
            "### Recommended Questions for Your Doctor Based on This Report:\n"
            "• Are all my recorded laboratory values within expected ranges for my health status?\n"
            "• Do any abnormal or borderline parameters require re-testing or confirmatory imaging?\n"
            "• Should my current treatment plan or daily medications be modified in light of these results?"
        )

    # General extraction: match words from question against document lines
    q_words = [w for w in norm_q.split() if len(w) >= 3 and w not in [
        "what", "where", "when", "which", "how", "this", "that", "from", "with",
        "does", "have", "listed", "mentioned", "about", "tell", "show"
    ]]

    matching_lines = []
    for line in lines:
        line_norm = normalize_text(line)
        if any(w in line_norm for w in q_words):
            matching_lines.append(line)

    if matching_lines:
        unique = list(dict.fromkeys(matching_lines))[:6]
        return "### Information Found in Document:\n" + "\n".join([f"• {l}" for l in unique])

    return "That information is not mentioned in this document."

