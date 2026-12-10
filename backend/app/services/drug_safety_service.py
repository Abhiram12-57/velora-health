import re
from typing import Any, Dict, List, Optional


KNOWN_INTERACTIONS = [
    {
        "drugs": ["warfarin", "aspirin"],
        "severity": "HIGH",
        "title": "Severe Bleeding Risk (Anticoagulant + Antiplatelet)",
        "description": "Combining Warfarin with Aspirin substantially magnifies the risk of major gastrointestinal and internal hemorrhages.",
        "recommendation": "Requires close INR monitoring. Clinician must evaluate whether combined therapy is strictly indicated."
    },
    {
        "drugs": ["warfarin", "ibuprofen"],
        "severity": "HIGH",
        "title": "Severe Gastrointestinal Bleeding Risk",
        "description": "NSAIDs like Ibuprofen increase gastrointestinal mucosal ulceration and enhance Warfarin's anticoagulant effects.",
        "recommendation": "Avoid concurrent use. Use Paracetamol / Acetaminophen for pain relief under medical advice."
    },
    {
        "drugs": ["lisinopril", "spironolactone"],
        "severity": "MODERATE",
        "title": "Hyperkalemia (Elevated Blood Potassium) Warning",
        "description": "Both ACE inhibitors and Potassium-sparing diuretics retain serum potassium, risking cardiac arrhythmias.",
        "recommendation": "Regularly monitor serum potassium and renal function (eGFR / Creatinine)."
    },
    {
        "drugs": ["metformin", "contrast"],
        "severity": "MODERATE",
        "title": "Lactic Acidosis & Contrast-Induced Nephropathy",
        "description": "Iodinated radiopaque contrast agents may impair renal clearance, leading to toxic Metformin accumulation.",
        "recommendation": "Withhold Metformin 48 hours prior to and after radiological contrast imaging."
    },
    {
        "drugs": ["clopidogrel", "omeprazole"],
        "severity": "MODERATE",
        "title": "Reduced Antiplatelet Efficacy",
        "description": "Omeprazole inhibits CYP2C19 metabolism, reducing Clopidogrel activation and diminishing cardiac protection.",
        "recommendation": "Consider switching to Pantoprazole or Rabeprazole if gastric acid suppression is needed."
    },
    {
        "drugs": ["atorvastatin", "clarithromycin"],
        "severity": "HIGH",
        "title": "Severe Myopathy & Rhabdomyolysis Risk",
        "description": "Macrolide antibiotics strongly inhibit CYP3A4, causing massive Statin blood level spikes and muscle breakdown.",
        "recommendation": "Temporarily withhold Atorvastatin during Macrolide antibiotic courses."
    },
    {
        "drugs": ["ciprofloxacin", "theophylline"],
        "severity": "HIGH",
        "title": "Theophylline Toxicity & Seizure Risk",
        "description": "Fluoroquinolones impair theophylline hepatic clearance, causing dangerous systemic toxicity.",
        "recommendation": "Reduce theophylline dosage by 50% or choose an alternative non-quinolone antibiotic."
    },
    {
        "drugs": ["ssri", "tramadol"],
        "severity": "HIGH",
        "title": "Serotonin Syndrome Risk",
        "description": "Combining serotonergic antidepressants with Tramadol can precipitate life-threatening Serotonin Syndrome.",
        "recommendation": "Avoid combination. Monitor for tremors, hyperthermia, agitation, and clonus."
    }
]

ALLERGY_PATTERNS = [
    {
        "allergen": "penicillin",
        "triggers": ["penicillin", "amoxicillin", "ampicillin", "augmentin", "piperacillin", "clavulanate"],
        "severity": "HIGH",
        "warning": "Cross-Reactive Beta-Lactam Anaphylaxis Risk",
        "recommendation": "Prescription contains a Penicillin-family antibiotic. Patient has a recorded Penicillin allergy."
    },
    {
        "allergen": "sulfa",
        "triggers": ["sulfamethoxazole", "bactrim", "septra", "sulfasalazine", "dapsone"],
        "severity": "HIGH",
        "warning": "Sulfonamide Hypersensitivity Risk",
        "recommendation": "Patient has a Sulfa allergy. Avoid sulfonamide antimicrobial therapy."
    },
    {
        "allergen": "aspirin",
        "triggers": ["aspirin", "ibuprofen", "naproxen", "diclofenac", "ketorolac", "nsaid"],
        "severity": "HIGH",
        "warning": "NSAID-Exacerbated Respiratory / Cutaneous Reaction",
        "recommendation": "Cross-reactive NSAID hypersensitivity. Avoid all systemic NSAIDs."
    }
]


def normalize_med_name(name: str) -> str:
    return re.sub(r"[^\w\s]", "", name.lower()).strip()


def evaluate_drug_interactions(
    medications: List[str],
    allergies: Optional[List[str]] = None
) -> Dict[str, Any]:
    norm_meds = [normalize_med_name(m) for m in medications if m and m.strip()]
    norm_allergies = [normalize_med_name(a) for a in (allergies or []) if a and a.strip()]

    found_interactions = []
    found_allergy_warnings = []

    # 1. Drug-Drug Interactions
    for rule in KNOWN_INTERACTIONS:
        matched_drugs = []
        for target_drug in rule["drugs"]:
            if any(target_drug in med for med in norm_meds):
                matched_drugs.append(target_drug)
        if len(matched_drugs) >= len(rule["drugs"]):
            found_interactions.append({
                "severity": rule["severity"],
                "title": rule["title"],
                "description": rule["description"],
                "recommendation": rule["recommendation"],
                "drugs_involved": matched_drugs,
            })

    # 2. Drug-Allergy Warnings
    for allergy_rule in ALLERGY_PATTERNS:
        has_allergy = any(allergy_rule["allergen"] in al for al in norm_allergies)
        if has_allergy:
            for trigger in allergy_rule["triggers"]:
                matched_med = next((m for m in norm_meds if trigger in m), None)
                if matched_med:
                    found_allergy_warnings.append({
                        "severity": allergy_rule["severity"],
                        "allergen": allergy_rule["allergen"],
                        "conflicting_medication": matched_med,
                        "warning": allergy_rule["warning"],
                        "recommendation": allergy_rule["recommendation"],
                    })

    overall_safety: str = "SAFE"
    if any(i["severity"] == "HIGH" for i in found_interactions) or len(found_allergy_warnings) > 0:
        overall_safety = "HIGH_RISK"
    elif any(i["severity"] == "MODERATE" for i in found_interactions):
        overall_safety = "MODERATE_RISK"

    return {
        "overall_safety": overall_safety,
        "medications_analyzed": medications,
        "allergies_screened": allergies or [],
        "interactions_count": len(found_interactions),
        "allergy_warnings_count": len(found_allergy_warnings),
        "interactions": found_interactions,
        "allergy_warnings": found_allergy_warnings,
        "clinical_disclaimer": "AI Pharmacology Screener — For educational & verification purposes. Always consult a licensed clinical pharmacist or physician."
    }
