import sys
import os
import json
import uuid
import datetime
import hmac
import hashlib

# Add backend directory to sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend'))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import HTTPException
from services.whatsapp_service import WhatsAppService, whatsapp_service
from services.ai.base import AIChatResponse
from services.ai.service import ai_service


def run_whatsapp_integration_tests():
    print("==================================================")
    print("RUNNING SECURE WHATSAPP HEALTH ASSISTANT TEST SUITE")
    print("==================================================")

    passed_count = 0
    total_tests = 20

    ws = WhatsAppService()
    ws.verify_token = "test_verify_token_123"
    ws.app_secret = "test_app_secret_456"

    user_a_id = f"user-a-{uuid.uuid4().hex[:6]}"
    user_b_id = f"user-b-{uuid.uuid4().hex[:6]}"
    phone_a = "14155552671"
    phone_b = "14155559999"

    # Mock user family members getter helper
    def mock_get_family_members(uid: str):
        if uid == user_a_id:
            return [
                {"id": f"mem-a1-{uid[:6]}", "name": "Patient Alpha (Self)", "relation": "Self"},
                {"id": f"mem-a2-{uid[:6]}", "name": "Patient Alpha Father", "relation": "Father"},
            ]
        elif uid == user_b_id:
            return [
                {"id": f"mem-b1-{uid[:6]}", "name": "Patient Beta (Self)", "relation": "Self"},
            ]
        return []

    # Mock context builder for AI service test queries
    from services.ai.context_builder import MedicalAIContextBuilder

    def mock_build_bundle(user_id: str, family_member_id: str):
        if "mem-b" in family_member_id and user_id != user_b_id:
            raise HTTPException(status_code=403, detail="Forbidden: You do not own or have access to this family member profile")
        if "mem-a" in family_member_id and user_id != user_a_id:
            raise HTTPException(status_code=403, detail="Forbidden: You do not own or have access to this family member profile")

        return (
            "=== PATIENT RECORD: Patient Alpha ===\nReports: CBC Blood Test (Hemoglobin: 14.2 g/dL).\nActive Medicine: Metformin 500 mg twice daily.\nReminders: 08:00 AM, 08:00 PM.",
            [{"label": "CBC Blood Test Report", "page_number": 1}],
            ["Doctor signature illegible"]
        )

    MedicalAIContextBuilder.build_patient_context_bundle = staticmethod(mock_build_bundle)

    # TEST 1: Webhook Verification GET Handler
    print("\n[TEST 1] Webhook Verification GET Handler")
    challenge = ws.verify_webhook_challenge(mode="subscribe", token="test_verify_token_123", challenge="11559933")
    assert challenge == "11559933"
    print("PASS: Valid verify token and mode returned hub.challenge")
    passed_count += 1

    # TEST 2: Webhook Verification Invalid Token Rejection
    print("\n[TEST 2] Webhook Verification Invalid Token Rejection (HTTP 403)")
    try:
        ws.verify_webhook_challenge(mode="subscribe", token="wrong_token", challenge="11559933")
        assert False, "Should have raised HTTP 403"
    except HTTPException as e:
        assert e.status_code == 403
        print(f"PASS: Rejected invalid verify token with HTTP {e.status_code}")
        passed_count += 1

    # TEST 3: HMAC SHA256 Signature Validation
    print("\n[TEST 3] HMAC SHA256 Signature Validation")
    body_payload = b'{"object":"whatsapp_business_account"}'
    valid_sig = "sha256=" + hmac.new(b"test_app_secret_456", body_payload, hashlib.sha256).hexdigest()
    assert ws.validate_signature(body_payload, valid_sig) is True
    assert ws.validate_signature(body_payload, "sha256=invalid_hash") is False
    print("PASS: HMAC SHA256 payload signature validated correctly")
    passed_count += 1

    # TEST 4: Unverified WhatsApp User Flow
    print("\n[TEST 4] Unverified WhatsApp User Response")
    unverified_res = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="Show my medicines",
        message_id="msg-001"
    )
    assert unverified_res["status"] == "unverified"
    assert "not yet linked" in unverified_res["reply"]
    print("PASS: Unverified user receives account linking instructions")
    passed_count += 1

    # TEST 5: Account Linking OTP Code Generation & Verification
    print("\n[TEST 5] Account Linking OTP Generation & Verification")
    link_info = ws.generate_link_code(user_id=user_a_id, phone_number=phone_a)
    code = link_info["link_code"]
    assert len(code) == 6

    # Verify link with valid code
    verify_res = ws.verify_link(user_id=user_a_id, phone_number=phone_a, link_code=code)
    assert verify_res["verified"] is True
    status_info = ws.get_user_status(user_id=user_a_id)
    assert status_info["connected"] is True
    print(f"PASS: Generated link code {code} and verified user {user_a_id}")
    passed_count += 1

    # TEST 6: User Identity Linking via WhatsApp Text Command ("LINK 123456")
    print("\n[TEST 6] User Identity Linking via WhatsApp Text Command")
    link_info_b = ws.generate_link_code(user_id=user_b_id, phone_number=phone_b)
    code_b = link_info_b["link_code"]

    res_link_msg = ws.process_incoming_message(
        sender_phone=phone_b,
        message_text=f"LINK {code_b}",
        message_id="msg-002"
    )
    assert res_link_msg["status"] == "linked"
    assert ws.get_user_status(user_b_id)["connected"] is True
    print("PASS: Phone B linked to User B via 'LINK <code>' WhatsApp message")
    passed_count += 1

    # TEST 7: Cross-User Identity Isolation
    print("\n[TEST 7] Cross-User Identity Isolation")
    conn_a = ws._connections_by_phone.get(phone_a)
    conn_b = ws._connections_by_phone.get(phone_b)
    assert conn_a["user_id"] == user_a_id
    assert conn_b["user_id"] == user_b_id
    assert conn_a["user_id"] != conn_b["user_id"]
    print("PASS: Phone A and Phone B cleanly mapped to distinct application users")
    passed_count += 1

    # TEST 8: Family Member Menu Prompt
    print("\n[TEST 8] Family Member Menu Prompt for User A")
    res_menu = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="Show my medicines",
        message_id="msg-003",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_menu["status"] == "menu_prompt"
    assert "Patient Alpha (Self)" in res_menu["reply"]
    assert "Patient Alpha Father" in res_menu["reply"]
    print("PASS: Prompted user to select family member from menu")
    passed_count += 1

    # TEST 9: Family Member Menu Selection ("1")
    print("\n[TEST 9] Family Member Menu Selection ('1')")
    res_select = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="1",
        message_id="msg-004",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_select["status"] == "member_selected"
    assert ws._connections_by_phone[phone_a]["selected_member_id"] == f"mem-a1-{user_a_id[:6]}"
    print("PASS: Active member context set to Patient Alpha")
    passed_count += 1

    # TEST 10: Health Query Routing to Existing AI Context Builder
    print("\n[TEST 10] Health Query Routing to Existing AI Service")
    res_chat = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="What are my active medicines?",
        message_id="msg-005",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_chat["status"] == "success"
    assert "response_text" in str(res_chat) or "reply" in res_chat
    print("PASS: Health query routed through ai_service.chat successfully")
    passed_count += 1

    # TEST 11: Ollama / Fallback Provider Transparency
    print("\n[TEST 11] Ollama / Fallback Provider Transparency")
    assert "provider_used" in res_chat
    print(f"PASS: Provider used='{res_chat['provider_used']}', is_fallback={res_chat['is_fallback']}")
    passed_count += 1

    # TEST 12: Source Traceability Metadata Formatting
    print("\n[TEST 12] Source Traceability Metadata Formatting")
    dummy_ai_resp = AIChatResponse(
        response_text="Hemoglobin level is 14.2 g/dL.",
        sources_used=[{"label": "CBC Blood Test Report", "page_number": 1}],
        uncertain_information=["Illegible doctor signature"],
        provider_used="LocalSafeAIProvider",
        is_fallback=True,
    )
    formatted = ws.format_whatsapp_response(dummy_ai_resp)
    assert "CBC Blood Test Report (Page 1)" in formatted
    assert "Uncertain Information Flagged" in formatted
    assert "Medical Disclaimer" in formatted
    print("PASS: WhatsApp message formatted with sources and uncertainty pills")
    passed_count += 1

    # TEST 13: 7-Language Response Support (Hindi - hi)
    print("\n[TEST 13] Multilingual WhatsApp Query Handling (Hindi)")
    ws._connections_by_phone[phone_a]["language"] = "hi"
    res_hi = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="मेरे टेस्ट रिजल्ट्स बताएं",
        message_id="msg-006",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_hi["status"] == "success"
    print("PASS: Multilingual query processed cleanly for language 'hi'")
    passed_count += 1

    # TEST 14: Medicine Information Query Retrieval
    print("\n[TEST 14] Medicine Information Query Retrieval")
    ws._connections_by_phone[phone_a]["language"] = "en"
    res_med = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="List all documented medications and dosages",
        message_id="msg-007",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_med["status"] == "success"
    print("PASS: Medicine query answered using existing medicine context")
    passed_count += 1

    # TEST 15: Reminder Information Query Retrieval
    print("\n[TEST 15] Reminder Information Query Retrieval")
    res_rem = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="What reminders are scheduled?",
        message_id="msg-008",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_rem["status"] == "success"
    print("PASS: Reminder information query processed using existing context")
    passed_count += 1

    # TEST 16: Message Idempotency (Duplicate Message Suppression)
    print("\n[TEST 16] Duplicate Message ID Suppression (Idempotency)")
    res_dup = ws.process_incoming_message(
        sender_phone=phone_a,
        message_text="What reminders are scheduled?",
        message_id="msg-008",
        mock_user_members_getter=mock_get_family_members
    )
    assert res_dup["status"] == "ignored"
    print("PASS: Duplicate message ID 'msg-008' suppressed cleanly")
    passed_count += 1

    # TEST 17: Rate Limiting Abuse Protection
    print("\n[TEST 17] Rate Limiting Abuse Protection")
    for i in range(16):
        ws.process_incoming_message(
            sender_phone="14155550000",
            message_text=f"Flood message {i}",
            message_id=f"msg-flood-{i}"
        )
    res_flood = ws.process_incoming_message(
        sender_phone="14155550000",
        message_text="Flood message capped",
        message_id="msg-flood-capped"
    )
    assert res_flood["status"] == "rate_limited"
    print("PASS: Excess message flood rate limited after threshold")
    passed_count += 1

    # TEST 18: Meta Webhook Payload Processor
    print("\n[TEST 18] Meta Webhook Payload Processor")
    meta_payload = {
        "object": "whatsapp_business_account",
        "entry": [
            {
                "id": "entry-1",
                "changes": [
                    {
                        "value": {
                            "messaging_product": "whatsapp",
                            "metadata": {"display_phone_number": "14155552671", "phone_number_id": "1001"},
                            "messages": [
                                {
                                    "from": phone_a,
                                    "id": "wamid.HBgLMTQxNTU1NTI2NzEVAgARGBI1",
                                    "timestamp": "1727145000",
                                    "type": "text",
                                    "text": {"body": "Summarize my health records"},
                                }
                            ],
                        }
                    }
                ],
            }
        ],
    }

    payload_results = ws.handle_webhook_payload(meta_payload, mock_user_members_getter=mock_get_family_members)
    assert len(payload_results) == 1
    assert payload_results[0]["status"] == "success"
    print("PASS: Official Meta webhook JSON payload parsed and routed successfully")
    passed_count += 1

    # TEST 19: Safe Outbound API Fallback when Live Credentials Missing
    print("\n[TEST 19] Safe Outbound API Fallback Behavior")
    out_res = ws.send_text_message(phone_a, "Hello from Family Health")
    assert out_res["delivered"] is False
    assert out_res["status"] == "simulated"
    print("PASS: Missing live Meta credentials handled safely without exceptions")
    passed_count += 1

    # TEST 20: User Disconnection & Account Unlinking
    print("\n[TEST 20] User Disconnection & Account Unlinking")
    dis_res = ws.disconnect_user(user_a_id)
    assert dis_res["status"] == "success"
    assert ws.get_user_status(user_a_id)["connected"] is False
    print("PASS: User A disconnected and unlinked cleanly")
    passed_count += 1

    print("\n==================================================")
    print(f"FINAL RESULT: {passed_count}/{total_tests} WHATSAPP TESTS PASSED")
    print("==================================================")
    assert passed_count == total_tests


if __name__ == "__main__":
    run_whatsapp_integration_tests()
