import urllib.request
import urllib.error
import json
import base64
import hmac
import hashlib
import time

BASE_URL = "http://localhost:8080"
JWT_SECRET = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzg5MzIwNzk2LCJleHAiOjIxMDQ4OTY3OTZ9.signature"

def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def generate_jwt(user_id: str, email: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "iss": "supabase",
        "sub": user_id,
        "email": email,
        "role": "authenticated",
        "exp": int(time.time()) + 3600
    }
    h_str = b64url_encode(json.dumps(header).encode('utf-8'))
    p_str = b64url_encode(json.dumps(payload).encode('utf-8'))
    sig = hmac.new(JWT_SECRET.encode('utf-8'), f"{h_str}.{p_str}".encode('utf-8'), hashlib.sha256).digest()
    return f"{h_str}.{p_str}.{b64url_encode(sig)}"

def make_req(path, method="GET", data=None, headers=None):
    url = f"{BASE_URL}{path}"
    headers = headers or {}
    req_data = None
    if data is not None:
        req_data = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode("utf-8")
            return resp.status, json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = {"raw": body}
        return e.code, parsed

def test_rest():
    ts = int(time.time())
    user_a = f"usr_user_a_{ts}"
    user_b = f"usr_user_b_{ts}"
    token_a = generate_jwt(user_a, f"user_a_{ts}@test.local")
    token_b = generate_jwt(user_b, f"user_b_{ts}@test.local")

    print("--- Test 1: Empty family members for user A ---")
    status, res = make_req(
        f"/rest/v1/family_members?select=id,name&user_id=eq.{user_a}",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    print("Status:", status, "Data:", res)
    assert status == 200
    assert isinstance(res, list)
    assert len(res) == 0
    print("[PASS] User A has empty family members list.")

    print("\n--- Test 2: Insert family member for user A ---")
    status, res = make_req(
        "/rest/v1/family_members",
        method="POST",
        data={
            "name": "Sarah Connor",
            "relation": "Spouse",
            "blood_group": "A+",
            "allergies": ["Penicillin"]
        },
        headers={"Authorization": f"Bearer {token_a}"}
    )
    print("Insert Status:", status, "Data:", res)
    assert status == 201
    member_id = res["id"]
    assert res["name"] == "Sarah Connor"
    assert res["user_id"] == user_a
    print("[PASS] Family member inserted with ID:", member_id)

    print("\n--- Test 3: User A queries family members ---")
    status, res = make_req(
        f"/rest/v1/family_members?select=id,name&user_id=eq.{user_a}",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    assert status == 200
    assert len(res) == 1
    assert res[0]["id"] == member_id
    print("[PASS] User A successfully retrieved their family member.")

    print("\n--- Test 4: User B cannot see User A's family member (RLS) ---")
    status, res = make_req(
        f"/rest/v1/family_members?select=id,name&user_id=eq.{user_a}",
        headers={"Authorization": f"Bearer {token_b}"}
    )
    print("User B query result:", res)
    assert status == 200
    assert len(res) == 0, "Security violation: User B saw User A's data!"
    print("[PASS] User B received 0 records for User A's member query. RLS verified!")

    print("\n--- Test 5: Insert health report for member ---")
    status, res = make_req(
        "/rest/v1/health_reports",
        method="POST",
        data={
            "member_id": member_id,
            "report_title": "Blood Test Report",
            "category": "Lab Report",
            "file_url": "reports/test.pdf"
        },
        headers={"Authorization": f"Bearer {token_a}"}
    )
    print("Report insert status:", status, "Data:", res)
    assert status == 201
    report_id = res["id"]
    print("[PASS] Health report created with ID:", report_id)

    print("\n--- Test 6: User A queries health reports ---")
    status, res = make_req(
        f"/rest/v1/health_reports?select=*&member_id=in.({member_id})",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    assert status == 200
    assert len(res) == 1
    assert res[0]["id"] == report_id
    print("[PASS] Health report queried successfully.")

    print("\n--- Test 7: User B cannot see User A's report (RLS) ---")
    status, res = make_req(
        f"/rest/v1/health_reports?select=*&member_id=in.({member_id})",
        headers={"Authorization": f"Bearer {token_b}"}
    )
    assert status == 200
    assert len(res) == 0, "Security violation: User B saw User A's report!"
    print("[PASS] User B blocked by RLS from User A's health reports.")

    print("\n--- Test 8: Clean up test data ---")
    status, _ = make_req(
        f"/rest/v1/family_members?id=eq.{member_id}",
        method="DELETE",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    assert status == 204 or status == 200
    print("[PASS] Cleaned up test family member.")

    print("\n[SUCCESS] ALL REST & RLS PROTOCOL TESTS PASSED 100%!")

if __name__ == "__main__":
    test_rest()
