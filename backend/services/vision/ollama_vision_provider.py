import json
import base64
import urllib.request
import urllib.error
import datetime
from typing import List, Optional, Dict, Any

from services.vision.base import (
    BaseVisionProvider,
    VisionHealthStatus,
    VisionCapabilities,
    MedicineScanCandidate,
    MedicineScanResponse,
)
from services.vision.config import LOCAL_VISION_BASE_URL, LOCAL_VISION_MODEL, LOCAL_VISION_TIMEOUT_SECONDS


class LocalOllamaVisionProvider(BaseVisionProvider):
    """
    Real Self-Hosted Ollama Vision Provider.
    Queries local Ollama HTTP API (http://127.0.0.1:11434).
    Dynamically checks for vision-capable models (e.g., moondream, llava).
    Processes image bytes via vision model inference.
    """

    def __init__(
        self,
        base_url: str = LOCAL_VISION_BASE_URL,
        model_name: str = LOCAL_VISION_MODEL,
        timeout: float = LOCAL_VISION_TIMEOUT_SECONDS
    ):
        self.base_url = base_url.rstrip("/")
        self.model_name = model_name
        self.timeout = timeout

    def _get_available_vision_models(self) -> List[str]:
        try:
            req = urllib.request.Request(f"{self.base_url}/api/tags", method="GET")
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    all_models = [m.get("name", "") for m in data.get("models", []) if m.get("name")]
                    vision_kws = ["moondream", "llava", "bakllava", "vision", "qwen2-vl", "phi3-vision"]
                    return [m for m in all_models if any(kw in m.lower() for kw in vision_kws)]
        except Exception:
            pass
        return []

    def health_check(self) -> VisionHealthStatus:
        vision_models = self._get_available_vision_models()
        if not vision_models:
            return VisionHealthStatus(
                provider_name="OllamaVision",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                capabilities=VisionCapabilities(
                    image_input=False,
                    text_extraction=False,
                    structured_output=False
                ),
                detail=f"Ollama server is active, but no vision model (e.g., '{self.model_name}') is installed."
            )

        selected_model = next((m for m in vision_models if self.model_name in m or m in self.model_name), vision_models[0])

        return VisionHealthStatus(
            provider_name="OllamaVision",
            base_url=self.base_url,
            model_name=selected_model,
            online=True,
            capabilities=VisionCapabilities(
                image_input=True,
                text_extraction=True,
                structured_output=True
            ),
            detail=f"Ollama vision engine online with active model '{selected_model}'."
        )

    def scan_medicine_image(self, image_bytes: bytes, filename: str) -> MedicineScanResponse:
        vision_models = self._get_available_vision_models()
        now_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

        if not vision_models:
            # Vision runtime unavailable fallback response
            return MedicineScanResponse(
                success=False,
                provider_used="VISION_RUNTIME_UNAVAILABLE",
                is_fallback=True,
                candidate=MedicineScanCandidate(confidence=0.0),
                uncertain_fields=["medicine_name", "strength", "dosage_form"],
                source_text="",
                disclaimer="Vision runtime unavailable. Please install a local vision model or enter medicine details manually.",
                generated_at=now_str
            )

        matched_model = next((m for m in vision_models if self.model_name in m or m in self.model_name), vision_models[0])
        b64_image = base64.b64encode(image_bytes).decode("utf-8")

        prompt = (
            "Analyze this medicine label/box photo. "
            "Extract ONLY visibly printed information. "
            "STRICT RULES:\n"
            "1. DO NOT invent or guess missing information.\n"
            "2. If dosage or frequency is not explicitly printed on the label, return null.\n"
            "3. DO NOT prescribe or suggest medical indications.\n"
            "Return JSON matching exact structure:\n"
            "{\n"
            '  "medicine_name": "extracted medicine name or null",\n'
            '  "brand_name": "extracted brand name or null",\n'
            '  "generic_name": "extracted generic name or null",\n'
            '  "strength": "e.g. 500 mg or null",\n'
            '  "dosage_form": "e.g. Tablet / Capsule or null",\n'
            '  "manufacturer": "company name or null",\n'
            '  "visible_instructions": "explicitly printed instructions or null",\n'
            '  "source_text": "all raw visible text from label"\n'
            "}"
        )

        payload = {
            "model": matched_model,
            "prompt": prompt,
            "images": [b64_image],
            "stream": False,
        }

        try:
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                f"{self.base_url}/api/generate",
                data=req_data,
                headers={"Content-Type": "application/json"},
                method="POST"
            )

            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                if resp.status == 200:
                    res_data = json.loads(resp.read().decode("utf-8"))
                    raw_content = res_data.get("response", "").strip()

                    # Clean markdown code blocks if present
                    clean_content = raw_content
                    if "```json" in clean_content:
                        clean_content = clean_content.split("```json")[1].split("```")[0].strip()
                    elif "```" in clean_content:
                        clean_content = clean_content.split("```")[1].split("```")[0].strip()

                    parsed = {}
                    try:
                        parsed = json.loads(clean_content)
                    except Exception:
                        # Attempt to extract JSON object via regex
                        import re
                        json_match = re.search(r"\{[\s\S]*\}", raw_content)
                        if json_match:
                            try:
                                parsed = json.loads(json_match.group(0))
                            except Exception:
                                pass

                    uncertain = []
                    med_name = parsed.get("medicine_name") or parsed.get("brand_name")
                    if not med_name:
                        # Fallback heuristic: look for medicine name words in raw_content
                        import re
                        med_re = re.search(r'(?:medicine|drug|name)[:\s]+([A-Za-z0-9\-\s]{3,30})', raw_content, re.I)
                        if med_re:
                            med_name = med_re.group(1).strip()
                        else:
                            uncertain.append("medicine_name")

                    strength = parsed.get("strength")
                    if not strength:
                        import re
                        str_re = re.search(r'\b(\d+(?:\.\d+)?)\s*(mg|g|mcg|ml|%)\b', raw_content, re.I)
                        if str_re:
                            strength = f"{str_re.group(1)} {str_re.group(2).upper()}"
                        else:
                            uncertain.append("strength")

                    dosage_form = parsed.get("dosage_form")
                    if not dosage_form:
                        import re
                        form_re = re.search(r'\b(tablet|capsule|syrup|injection|ointment|drops|inhaler)\b', raw_content, re.I)
                        if form_re:
                            dosage_form = form_re.group(1).capitalize()
                        else:
                            uncertain.append("dosage_form")

                    candidate = MedicineScanCandidate(
                        medicine_name=med_name,
                        brand_name=parsed.get("brand_name") or med_name,
                        generic_name=parsed.get("generic_name"),
                        strength=strength,
                        dosage_form=dosage_form,
                        manufacturer=parsed.get("manufacturer"),
                        visible_instructions=parsed.get("visible_instructions"),
                        confidence=0.85 if med_name else 0.3
                    )

                    return MedicineScanResponse(
                        success=bool(med_name),
                        provider_used="ollama-vision",
                        is_fallback=False,
                        candidate=candidate,
                        uncertain_fields=uncertain,
                        source_text=raw_content,
                        generated_at=now_str
                    )

        except Exception as err:
            print(f"Ollama vision execution warning: {err}")

        return MedicineScanResponse(
            success=False,
            provider_used="ollama-vision-failed",
            is_fallback=True,
            candidate=MedicineScanCandidate(confidence=0.0),
            uncertain_fields=["medicine_name", "strength", "dosage_form"],
            source_text="",
            disclaimer="Failed to analyze medicine photo. Please check image clarity or enter details manually.",
            generated_at=now_str
        )
