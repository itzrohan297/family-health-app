import urllib.request
import urllib.error
import json
import sys

BASE_URL = "http://localhost:8080/auth/v1"

def make_req(path, method="GET", data=None, headers=None):
    url = f"{BASE_URL}{path}"
    headers = headers or {}
    req_data = None
    if data is not None:
        req_data = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            body = response.read().decode("utf-8")
            status = response.status
            return status, json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = {"raw": body}
        return e.code, parsed

def run_tests():
    print("--- 1. Testing Default Account Password Login ---")
    status, res = make_req(
        "/token?grant_type=password",
        method="POST",
        data={"email": "pandeyrohan130@gmail.com", "password": "FamilyHealth@2026"}
    )
    print(f"Login Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    assert "access_token" in res, "Missing access_token"
    assert "user" in res, "Missing user"
    assert res["user"]["email"] == "pandeyrohan130@gmail.com"
    token = res["access_token"]
    print("[PASS] Default user login succeeded. Access token generated.")

    print("\n--- 2. Testing Invalid Password Rejection ---")
    status, res = make_req(
        "/token?grant_type=password",
        method="POST",
        data={"email": "pandeyrohan130@gmail.com", "password": "wrong_password_999"}
    )
    print(f"Invalid Login Status: {status}")
    assert status == 400, f"Expected 400 for wrong password, got {status}: {res}"
    assert "Invalid login credentials" in str(res), f"Unexpected error message: {res}"
    print("[PASS] Invalid password correctly rejected with 400.")

    print("\n--- 3. Testing Sign Up With New User ---")
    new_email = "new_member_tester@familyhealth.local"
    new_pwd = "SecurePassword@123"
    status, res = make_req(
        "/signup",
        method="POST",
        data={
            "email": new_email,
            "password": new_pwd,
            "data": {"full_name": "New Family Member"}
        }
    )
    print(f"Sign Up Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    assert res.get("email") == new_email
    assert "access_token" in res
    print("[PASS] User sign up succeeded.")

    print("\n--- 4. Testing Duplicate User Sign Up Rejection ---")
    status, res = make_req(
        "/signup",
        method="POST",
        data={
            "email": new_email,
            "password": new_pwd,
            "data": {"full_name": "Duplicate Member"}
        }
    )
    print(f"Duplicate Sign Up Status: {status}")
    assert status == 400, f"Expected 400 for duplicate email, got {status}: {res}"
    assert "User already registered" in str(res), f"Unexpected message: {res}"
    print("[PASS] Duplicate sign up correctly rejected.")

    print("\n--- 5. Testing Sign In With Newly Created User ---")
    status, res = make_req(
        "/token?grant_type=password",
        method="POST",
        data={"email": new_email, "password": new_pwd}
    )
    print(f"New User Sign In Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    new_token = res["access_token"]
    print("[PASS] New user successfully authenticated.")

    print("\n--- 6. Testing /auth/v1/user Session Retrieval With Token ---")
    status, res = make_req(
        "/user",
        method="GET",
        headers={"Authorization": f"Bearer {new_token}"}
    )
    print(f"Get User Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    assert res.get("email") == new_email
    assert res.get("user_metadata", {}).get("full_name") == "New Family Member"
    print("[PASS] User session retrieval verified.")

    print("\n--- 7. Testing Password Recovery & Reset Flow ---")
    status, res = make_req(
        "/recover",
        method="POST",
        data={"email": new_email}
    )
    print(f"Password Recover Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    print("[PASS] Recovery initiated.")

    updated_pwd = "UpdatedPassword@456"
    status, res = make_req(
        "/user",
        method="PUT",
        data={"password": updated_pwd},
        headers={"Authorization": f"Bearer {new_token}"}
    )
    print(f"Password Update Status: {status}")
    assert status == 200, f"Expected 200, got {status}: {res}"
    print("[PASS] Password successfully updated.")

    # Verify old password is now rejected
    status, res = make_req(
        "/token?grant_type=password",
        method="POST",
        data={"email": new_email, "password": new_pwd}
    )
    assert status == 400, f"Expected 400 with old password, got {status}"
    print("[PASS] Old password successfully invalidated.")

    # Verify new password is accepted
    status, res = make_req(
        "/token?grant_type=password",
        method="POST",
        data={"email": new_email, "password": updated_pwd}
    )
    assert status == 200, f"Expected 200 with new password, got {status}"
    print("[PASS] New password successfully validated.")

    print("\n--- 8. Testing Logout ---")
    status, res = make_req("/logout", method="POST")
    print(f"Logout Status: {status}")
    assert status == 204 or status == 200, f"Expected 204/200, got {status}"
    print("[PASS] Logout succeeded.")

    print("\n[SUCCESS] ALL AUTHENTICATION ENDPOINTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    run_tests()
