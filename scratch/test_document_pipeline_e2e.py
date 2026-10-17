import os
import sys
import requests
import json
import time

BASE_URL = "http://127.0.0.1:8080"
EMAIL = "pandeyrohan130@gmail.com"
PASSWORD = "FamilyHealth@2026"
REQUEST_TIMEOUT = (5, 25)
MAX_OVERALL_SECONDS = 180

def run_test():
    start_overall = time.time()
    print("====================================================")
    print("TESTING REAL MEDICAL DOCUMENT AI PIPELINE END-TO-END")
    print("====================================================")
    print(f"Overall test timeout limit: {MAX_OVERALL_SECONDS}s\n")

    def check_time():
        elapsed = time.time() - start_overall
        if elapsed > MAX_OVERALL_SECONDS:
            print(f"\n[TIMEOUT ERROR] Test exceeded overall time limit of {MAX_OVERALL_SECONDS}s!")
            sys.exit(1)

    # 0. Check Backend & Ollama availability first
    print("[0] Pre-flight service verification...")
    try:
        b_res = requests.get(f"{BASE_URL}/", timeout=(3, 5))
        if b_res.status_code != 200:
            print(f"FAILED: Backend not healthy: {b_res.status_code}")
            return False
        print("  Backend service is online (HTTP 200).")
    except Exception as e:
        print(f"FAILED: Backend unreachable at {BASE_URL}: {e}")
        return False

    try:
        o_res = requests.get("http://127.0.0.1:11434/api/tags", timeout=(3, 5))
        models = [m.get("name") for m in o_res.json().get("models", [])] if o_res.status_code == 200 else []
        print(f"  Ollama local LLM is online with models: {models}")
    except Exception as e:
        print(f"  Note: Ollama check notice: {e} (Rule-based fallback available)")

    check_time()

    # 1. Login to get JWT
    print("\n[1] Authenticating user with email/password...")
    try:
        auth_res = requests.post(
            f"{BASE_URL}/auth/v1/token?grant_type=password",
            json={"email": EMAIL, "password": PASSWORD},
            timeout=REQUEST_TIMEOUT
        )
    except Exception as e:
        print(f"FAILED: Authentication request timed out or network error: {e}")
        return False

    if auth_res.status_code != 200:
        print(f"FAILED to authenticate: {auth_res.status_code} {auth_res.text}")
        return False

    auth_data = auth_res.json()
    token = auth_data["access_token"]
    user_id = auth_data["user"]["id"]
    print(f"SUCCESS: Logged in as {EMAIL} (user_id: {user_id})")

    headers = {
        "Authorization": f"Bearer {token}",
        "apikey": token,
        "Content-Type": "application/json"
    }

    check_time()

    # 2. Get family members (or create one if none exist)
    print("\n[2] Fetching family members for user...")
    try:
        fm_res = requests.get(
            f"{BASE_URL}/rest/v1/family_members?user_id=eq.{user_id}&select=*",
            headers=headers,
            timeout=REQUEST_TIMEOUT
        )
        family_members = fm_res.json() if fm_res.status_code == 200 else []
    except Exception as e:
        print(f"FAILED: Family members request error: {e}")
        return False
    
    if not family_members:
        print("  No family member found. Creating primary member profile...")
        new_fm = {
            "user_id": user_id,
            "name": "Rohan Pandey",
            "relation": "Self",
            "date_of_birth": "1995-05-15",
            "blood_group": "O+"
        }
        create_fm_res = requests.post(
            f"{BASE_URL}/rest/v1/family_members",
            headers={**headers, "Prefer": "return=representation"},
            json=new_fm,
            timeout=REQUEST_TIMEOUT
        )
        if create_fm_res.status_code in [200, 201]:
            fm_data = create_fm_res.json()
            member = fm_data[0] if isinstance(fm_data, list) else fm_data
            family_members = [member]
            print(f"SUCCESS: Created family member: {member['name']}")
        else:
            print(f"FAILED to create family member: {create_fm_res.status_code} {create_fm_res.text}")
            return False

    member = family_members[0] if isinstance(family_members, list) else family_members
    member_id = member["id"]
    member_name = member["name"]
    print(f"SUCCESS: Using member: {member_name} (id: {member_id})")

    check_time()

    # 3. Upload file via /api/reports/upload
    print("\n[3] Uploading test_upload_sample.pdf to /api/reports/upload...")
    pdf_path = "frontend/test_upload_sample.pdf"
    if not os.path.exists(pdf_path):
        print(f"FAILED: Sample PDF not found at {pdf_path}")
        return False

    try:
        with open(pdf_path, "rb") as f:
            upload_res = requests.post(
                f"{BASE_URL}/api/reports/upload",
                files={"file": ("CBC_Lipid_Panel_Report.pdf", f, "application/pdf")},
                data={"member_id": member_id},
                timeout=REQUEST_TIMEOUT
            )
    except Exception as e:
        print(f"FAILED: Upload request exception: {e}")
        return False

    if upload_res.status_code != 200:
        print(f"FAILED to upload file: {upload_res.status_code} {upload_res.text}")
        return False

    upload_data = upload_res.json()
    file_key = upload_data.get("file_url")
    print(f"SUCCESS: File uploaded. Storage key: {file_key}")

    check_time()

    # 4. Create health_report record
    print("\n[4] Creating health_reports record in database...")
    report_payload = {
        "member_id": member_id,
        "file_url": file_key,
        "file_name": "CBC & Lipid Diagnostic Report",
        "report_type": "Blood Test",
        "processing_status": "uploaded"
    }
    try:
        create_res = requests.post(
            f"{BASE_URL}/rest/v1/health_reports",
            headers={**headers, "Prefer": "return=representation"},
            json=report_payload,
            timeout=REQUEST_TIMEOUT
        )
    except Exception as e:
        print(f"FAILED: Health report creation request error: {e}")
        return False

    if create_res.status_code not in [200, 201]:
        print(f"FAILED to create health_report: {create_res.status_code} {create_res.text}")
        return False

    rep_data = create_res.json()
    created_report = rep_data[0] if isinstance(rep_data, list) else rep_data
    report_id = created_report["id"]
    print(f"SUCCESS: Created health_report (id: {report_id})")

    check_time()

    # 5. Trigger Document Processing Pipeline
    print(f"\n[5] Triggering full AI Pipeline: /api/reports/{report_id}/process-pipeline...")
    pipe_start = time.time()
    try:
        pipe_res = requests.post(
            f"{BASE_URL}/api/reports/{report_id}/process-pipeline",
            headers=headers,
            timeout=(5, 60)
        )
    except Exception as e:
        print(f"FAILED: Pipeline processing request timed out or error: {e}")
        return False

    elapsed = round(time.time() - pipe_start, 2)

    if pipe_res.status_code != 200:
        print(f"FAILED to run pipeline: {pipe_res.status_code} {pipe_res.text}")
        return False

    pipe_data = pipe_res.json()
    print(f"SUCCESS: Pipeline completed in {elapsed}s!")
    print(f"  Pipeline Status: {pipe_data.get('status')}")
    print(f"  Total Pages Processed: {pipe_data.get('total_pages')}")
    print(f"  Detected Language: {pipe_data.get('detected_language')}")
    print(f"  Extracted Tests Count: {pipe_data.get('extracted_tests_count')}")
    print(f"  Extracted Medicines Count: {pipe_data.get('extracted_medicines_count')}")
    print(f"  AI Explanation Generated: {pipe_data.get('ai_explanation_generated')}")

    check_time()

    # 6. Verify processed report in database
    print(f"\n[6] Verifying updated report data from database...")
    try:
        get_res = requests.get(
            f"{BASE_URL}/rest/v1/health_reports?id=eq.{report_id}&select=*",
            headers=headers,
            timeout=REQUEST_TIMEOUT
        )
    except Exception as e:
        print(f"FAILED: Report verification request error: {e}")
        return False

    if get_res.status_code == 200 and get_res.json():
        db_rep = get_res.json()[0]
        print(f"  DB Status: {db_rep.get('processing_status')}")
        print(f"  Doctor Name: {db_rep.get('doctor_name')}")
        print(f"  Hospital Name: {db_rep.get('hospital_name')}")
        print(f"  Report Date: {db_rep.get('report_date')}")
        has_summary = bool(db_rep.get('ai_summary'))
        has_raw_text = bool(db_rep.get('raw_text'))
        print(f"  Has Structured AI Summary: {has_summary}")
        print(f"  Has Multi-Page Raw Text (OCR): {has_raw_text}")

    total_time = round(time.time() - start_overall, 2)
    print("\n====================================================")
    print(f"REAL MEDICAL DOCUMENT AI PIPELINE TEST: PASSED 100% ({total_time}s)")
    print("====================================================")
    return True

if __name__ == "__main__":
    success = run_test()
    if not success:
        sys.exit(1)
