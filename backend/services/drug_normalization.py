import requests
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

# Known fallback normalization dictionary for offline/fast concept lookup
KNOWN_DRUG_NORMALIZATIONS: Dict[str, Dict[str, str]] = {
    "aspirin": {"normalized_name": "Aspirin", "rxcui": "1191"},
    "ecosprin": {"normalized_name": "Aspirin", "rxcui": "1191"},
    "disprin": {"normalized_name": "Aspirin", "rxcui": "1191"},
    "warfarin": {"normalized_name": "Warfarin", "rxcui": "11289"},
    "coumadin": {"normalized_name": "Warfarin", "rxcui": "11289"},
    "amoxicillin": {"normalized_name": "Amoxicillin", "rxcui": "723"},
    "mox": {"normalized_name": "Amoxicillin", "rxcui": "723"},
    "metformin": {"normalized_name": "Metformin", "rxcui": "6809"},
    "glycomet": {"normalized_name": "Metformin", "rxcui": "6809"},
    "atorvastatin": {"normalized_name": "Atorvastatin", "rxcui": "83367"},
    "lipitor": {"normalized_name": "Atorvastatin", "rxcui": "83367"},
    "atorva": {"normalized_name": "Atorvastatin", "rxcui": "83367"},
    "ibuprofen": {"normalized_name": "Ibuprofen", "rxcui": "5640"},
    "brufen": {"normalized_name": "Ibuprofen", "rxcui": "5640"},
    "advil": {"normalized_name": "Ibuprofen", "rxcui": "5640"},
    "paracetamol": {"normalized_name": "Acetaminophen", "rxcui": "161"},
    "acetaminophen": {"normalized_name": "Acetaminophen", "rxcui": "161"},
    "crocin": {"normalized_name": "Acetaminophen", "rxcui": "161"},
    "dolo": {"normalized_name": "Acetaminophen", "rxcui": "161"},
    "lisinopril": {"normalized_name": "Lisinopril", "rxcui": "29046"},
    "zestril": {"normalized_name": "Lisinopril", "rxcui": "29046"},
    "clopidogrel": {"normalized_name": "Clopidogrel", "rxcui": "32968"},
    "plavix": {"normalized_name": "Clopidogrel", "rxcui": "32968"},
}


class DrugNormalizationService:
    """
    Drug Normalization Service that maps medicine names (brand/generic/raw)
    to normalized ingredient names and RxNorm CUIs using RxNorm APIs and fallback maps.
    DOES NOT guess or invent ingredients.
    """

    def normalize_medicine(self, medicine_name: str) -> Dict[str, Any]:
        """
        Normalizes a medicine name string.
        Returns:
        {
          "original_name": str,
          "normalized_name": Optional[str],
          "rxcui": Optional[str],
          "is_normalized": bool
        }
        """
        clean_name = medicine_name.strip()
        lower_name = clean_name.lower()

        # Extract primary word (e.g., "Amoxicillin 500mg" -> "amoxicillin")
        words = lower_name.split()
        first_word = words[0] if words else lower_name

        # 1. Check known lookup dictionary
        if lower_name in KNOWN_DRUG_NORMALIZATIONS:
            entry = KNOWN_DRUG_NORMALIZATIONS[lower_name]
            return {
                "original_name": clean_name,
                "normalized_name": entry["normalized_name"],
                "rxcui": entry["rxcui"],
                "is_normalized": True
            }

        if first_word in KNOWN_DRUG_NORMALIZATIONS:
            entry = KNOWN_DRUG_NORMALIZATIONS[first_word]
            return {
                "original_name": clean_name,
                "normalized_name": entry["normalized_name"],
                "rxcui": entry["rxcui"],
                "is_normalized": True
            }

        # 2. Query RxNorm REST API (rxnav.nlm.nih.gov)
        try:
            url = f"https://rxnav.nlm.nih.gov/REST/rxcui.json?name={requests.utils.quote(clean_name)}"
            res = requests.get(url, timeout=3.0)
            if res.status_code == 200:
                data = res.json()
                id_group = data.get("idGroup", {})
                rxnorm_ids = id_group.get("rxnormId", [])
                if rxnorm_ids:
                    rxcui = rxnorm_ids[0]
                    # Fetch concept details
                    concept_url = f"https://rxnav.nlm.nih.gov/REST/rxcui/{rxcui}/properties.json"
                    c_res = requests.get(concept_url, timeout=3.0)
                    norm_name = clean_name
                    if c_res.status_code == 200:
                        c_data = c_res.json()
                        norm_name = c_data.get("properties", {}).get("name", clean_name)

                    return {
                        "original_name": clean_name,
                        "normalized_name": norm_name,
                        "rxcui": rxcui,
                        "is_normalized": True
                    }
        except Exception as e:
            logger.warning(f"RxNorm API call failed for '{clean_name}': {e}")

        # 3. If cannot normalize with high confidence
        return {
            "original_name": clean_name,
            "normalized_name": None,
            "rxcui": None,
            "is_normalized": False
        }


drug_normalization_service = DrugNormalizationService()
