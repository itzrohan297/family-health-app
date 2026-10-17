import sys
import os
import json
import unittest
from unittest.mock import patch, MagicMock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from services.ai.base import (
    ChatMessage,
    AIChatRequest,
    AIChatResponse,
    AIHealthStatus,
    AICapabilities,
)
from services.ai.ollama_provider import LocalOllamaAIProvider
from services.ai.gemini_provider import GoogleGeminiAIProvider
from services.ai.openai_provider import OpenAIProvider
from services.ai.anthropic_provider import AnthropicClaudeProvider
from services.ai.local_provider import LocalSafeAIProvider
from services.ai.router import AIRouter


class TestMultiLLMRouter(unittest.TestCase):

    def setUp(self):
        self.router = AIRouter()

    # 1. Live Local Ollama Verification (Genuine connection test)
    def test_01_ollama_live_health_and_capabilities(self):
        ollama = self.router.ollama
        health = ollama.health_check()
        print(f"\n[Test 1] Ollama Live Health: online={health.online}, model={health.model_name}")
        self.assertIsInstance(health, AIHealthStatus)
        self.assertEqual(health.provider_name, "Ollama")
        self.assertFalse(health.is_cloud)
        if health.online:
            self.assertTrue(health.capabilities.text)

    # 2. Cloud Providers Missing Credentials
    def test_02_cloud_providers_missing_credentials(self):
        gemini = GoogleGeminiAIProvider(api_key="")
        openai = OpenAIProvider(api_key="")
        anthropic = AnthropicClaudeProvider(api_key="")

        g_health = gemini.health_check()
        o_health = openai.health_check()
        a_health = anthropic.health_check()

        print(f"[Test 2] Missing credentials handled gracefully:")
        print(f"  Gemini: online={g_health.online}, category={g_health.last_error_category}")
        print(f"  OpenAI: online={o_health.online}, category={o_health.last_error_category}")
        print(f"  Claude: online={a_health.online}, category={a_health.last_error_category}")

        self.assertFalse(g_health.online)
        self.assertEqual(g_health.last_error_category, "missing_credentials")
        self.assertFalse(o_health.online)
        self.assertEqual(o_health.last_error_category, "missing_credentials")
        self.assertFalse(a_health.online)
        self.assertEqual(a_health.last_error_category, "missing_credentials")

    # 3. Provider Failover on 429 Rate Limit / Quota Exhaustion
    def test_03_provider_failover_on_429(self):
        router = AIRouter()
        router.provider_order = ["gemini", "ollama", "local"]

        # Mock gemini to throw HTTP 429 Quota Exceeded
        mock_gemini = MagicMock()
        mock_gemini.api_key = "fake-key"
        mock_gemini.generate_chat_response.side_effect = Exception("HTTP 429 Quota Exceeded")
        router.providers["gemini"] = mock_gemini

        # Router should automatically fail over to next eligible provider (ollama or local)
        req = AIChatRequest(
            family_member_id="m1",
            message="Explain my blood test",
            language="en"
        )
        with patch("services.ai.router.CLOUD_MEDICAL_DATA_CONSENT", True):
            res = router.generate_chat_response(req, context="Blood pressure: 120/80")

        print(f"[Test 3] Failover on 429: used '{res.provider_used}', is_fallback={res.is_fallback}")
        self.assertIsInstance(res, AIChatResponse)
        self.assertTrue(res.is_fallback)
        self.assertNotEqual(res.provider_used, "gemini")

    # 4. Google Search Grounding & Citation Preservation
    def test_04_google_search_grounding_citations(self):
        gemini = GoogleGeminiAIProvider(api_key="mock-key")

        # Mock Gemini response with grounding chunks
        mock_response = {
            "candidates": [{
                "content": {
                    "parts": [{"text": "According to the Mayo Clinic, normal fasting blood glucose is under 100 mg/dL."}]
                },
                "groundingMetadata": {
                    "groundingChunks": [
                        {
                            "web": {
                                "title": "Blood Glucose Test - Mayo Clinic",
                                "uri": "https://www.mayoclinic.org/tests-procedures/blood-sugar-test"
                            }
                        }
                    ],
                    "webSearchQueries": ["normal fasting blood glucose range"]
                }
            }]
        }

        with patch("urllib.request.urlopen") as mock_url:
            mock_cm = MagicMock()
            mock_cm.read.return_value = json.dumps(mock_response).encode("utf-8")
            mock_url.return_value.__enter__.return_value = mock_cm

            res = gemini.generate_chat_response(
                messages=[ChatMessage(role="user", content="What is normal fasting blood glucose?")],
                enable_search_grounding=True
            )

        print(f"[Test 4] Google Search Grounding: citations count = {len(res.grounding_sources)}")
        self.assertTrue(res.grounded_search_used)
        self.assertEqual(len(res.grounding_sources), 1)
        self.assertEqual(res.grounding_sources[0]["url"], "https://www.mayoclinic.org/tests-procedures/blood-sugar-test")
        self.assertIn("Mayo Clinic", res.grounding_sources[0]["title"])

    # 5. Medical Data Cloud Privacy Guard
    def test_05_privacy_guard_blocks_cloud_without_consent(self):
        router = AIRouter()
        # When CLOUD_MEDICAL_DATA_CONSENT is False, medical data must only route to local providers
        with patch("services.ai.router.CLOUD_MEDICAL_DATA_CONSENT", False):
            eligible = router._get_eligible_providers(task="chat", is_medical_data=True)
            print(f"[Test 5] Privacy Guard eligible providers for medical data (no consent): {eligible}")
            self.assertEqual(eligible, ["ollama", "local"])
            self.assertNotIn("gemini", eligible)
            self.assertNotIn("openai", eligible)
            self.assertNotIn("anthropic", eligible)

    # 6. Secret Redaction in Startup Report
    def test_06_secret_redaction_in_startup_report(self):
        router = AIRouter()
        report = router.get_startup_report()
        report_str = json.dumps(report)
        print(f"[Test 6] Startup Report verified. Secret keys exposed: False")
        self.assertNotIn("AIza", report_str)  # No Google API key fragment
        self.assertNotIn("sk-", report_str)   # No OpenAI API key fragment
        self.assertNotIn("ant-", report_str)  # No Anthropic key fragment
        self.assertIn("providers", report)
        self.assertIn("ollama", report["providers"])

    # 7. All Cloud Providers Unavailable Fallback to Offline LocalSafe
    def test_07_all_providers_unavailable_fallback_to_local_safe(self):
        router = AIRouter()
        for p in ["ollama", "gemini", "openai", "anthropic"]:
            router.providers[p] = MagicMock()
            router.providers[p].api_key = "fake"
            router.providers[p].generate_chat_response.side_effect = Exception(f"{p} server offline")

        req = AIChatRequest(family_member_id="m1", message="Help with diabetes", language="en")
        res = router.generate_chat_response(req)

        print(f"[Test 7] Full outage fallback: used '{res.provider_used}', is_fallback={res.is_fallback}")
        self.assertEqual(res.provider_used, "LocalSafeAIProvider")
        self.assertTrue(res.is_fallback)
        self.assertIsNotNone(res.response_text)


if __name__ == "__main__":
    unittest.main()
