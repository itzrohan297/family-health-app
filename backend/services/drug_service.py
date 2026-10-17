import os
import json
import uuid
import requests
from typing import List, Dict, Any, Optional
from datetime import datetime

from services.drug_normalization import drug_normalization_service
from services.drug_interaction_provider import drug_interaction_provider, InteractionEvidenceResult
from services.medicine_service import medicine_service

SUPABASE_URL = os.getenv("SUPABASE_URL", "http://localhost:8000")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class DrugService:
    """
    Drug Service handling safety checking of active medication combinations.
    Enforces that ONLY confirmed active medicines participate.
    Excludes pending, stopped, completed, and ignored items.
    """

    def _get_headers(self) -> Dict[str, str]:
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY
        return {
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }

    def _get_url(self) -> str:
        return (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")

    def generate_active_medicine_pairs(self, member_id: str) -> List[Dict[str, Any]]:
        """
        Fetches CONFIRMED ACTIVE medicines for a family member and generates unique pairs.
        Avoids duplicates (A+B is identical to B+A).
        """
        # Fetch active medicines only
        active_medicines = medicine_service.list_medicines(member_id, status_filter="active")

        pairs = []
        n = len(active_medicines)
        for i in range(n):
            for j in range(i + 1, n):
                med_a = active_medicines[i]
                med_b = active_medicines[j]
                
                # Alphabetical ordering to guarantee A+B == B+A consistency
                if med_a["medicine_name"].lower() > med_b["medicine_name"].lower():
                    med_a, med_b = med_b, med_a

                pairs.append({
                    "med_a": med_a,
                    "med_b": med_b
                })

        return pairs

    def check_member_interactions(self, user_id: str, member_id: str) -> List[Dict[str, Any]]:
        """
        Executes interaction checks for all active medicine pairs of a family member.
        Caches/stores results in Supabase.
        """
        pairs = self.generate_active_medicine_pairs(member_id)
        results = []

        headers = self._get_headers()
        url = f"{self._get_url()}/rest/v1/drug_interaction_checks"

        for pair in pairs:
            med_a = pair["med_a"]
            med_b = pair["med_b"]

            # Normalize medicines
            norm_a = drug_normalization_service.normalize_medicine(med_a["medicine_name"])
            norm_b = drug_normalization_service.normalize_medicine(med_b["medicine_name"])

            # Check interactions
            evidence_res = drug_interaction_provider.check_interactions(
                drug_a_raw=med_a["medicine_name"],
                drug_b_raw=med_b["medicine_name"],
                norm_a=norm_a["normalized_name"],
                norm_b=norm_b["normalized_name"]
            )

            result_dict = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "family_member_id": member_id,
                "medicine_a_id": med_a["id"],
                "medicine_b_id": med_b["id"],
                "medicine_a_name": med_a["medicine_name"],
                "medicine_b_name": med_b["medicine_name"],
                "normalized_drug_a": norm_a["normalized_name"],
                "normalized_drug_b": norm_b["normalized_name"],
                "status": evidence_res.status,
                "interaction_found": evidence_res.interaction_found,
                "evidence": evidence_res.evidence,
                "source": evidence_res.source,
                "source_url": evidence_res.source_url,
                "source_section": evidence_res.source_section,
                "source_version": evidence_res.source_version,
                "confidence": evidence_res.confidence,
                "disclaimer": evidence_res.disclaimer,
                "checked_at": datetime.utcnow().isoformat()
            }

            # Save to database (also sync fallback fields to drug_interactions table if needed)
            db_row = {
                "user_id": user_id,
                "family_member_id": member_id,
                "medicine_a_id": med_a["id"],
                "medicine_b_id": med_b["id"],
                "medicine_a_name": med_a["medicine_name"],
                "medicine_b_name": med_b["medicine_name"],
                "normalized_drug_a": norm_a["normalized_name"],
                "normalized_drug_b": norm_b["normalized_name"],
                "status": evidence_res.status,
                "interaction_found": evidence_res.interaction_found,
                "evidence": evidence_res.evidence,
                "source": evidence_res.source,
                "source_url": evidence_res.source_url,
                "source_section": evidence_res.source_section,
                "source_version": evidence_res.source_version
            }

            try:
                requests.post(url, headers=headers, json=db_row)
            except Exception as e:
                print(f"Warning: Storing drug interaction check failed: {e}")

            results.append(result_dict)

        return results

    def get_cached_member_interactions(self, user_id: str, member_id: str) -> List[Dict[str, Any]]:
        """
        Retrieves cached interaction check results for a family member.
        """
        headers = self._get_headers()
        url = f"{self._get_url()}/rest/v1/drug_interaction_checks?user_id=eq.{user_id}&family_member_id=eq.{member_id}&order=checked_at.desc"
        try:
            res = requests.get(url, headers=headers, timeout=5)
            if res.status_code == 200 and res.json():
                return res.json()
        except Exception:
            pass

        # If no DB records found or network offline, generate fresh check
        return self.check_member_interactions(user_id, member_id)


drug_service = DrugService()
