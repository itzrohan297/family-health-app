import urllib.request
import json
import sys

def check(url, method="GET"):
    try:
        req = urllib.request.Request(url, method=method)
        with urllib.request.urlopen(req, timeout=10) as r:
            body = r.read().decode("utf-8")
            print(f"[SUCCESS] {method} {url} -> {r.status} (body length: {len(body)})")
            try:
                data = json.loads(body)
                if isinstance(data, list):
                    names = [p.get("provider_name") for p in data]
                    print(f"          Registered providers ({len(data)}): {names}")
                elif isinstance(data, dict):
                    print(f"          Keys: {list(data.keys())[:6]}")
                    if "provider_name" in data:
                        print(f"          Provider: {data.get('provider_name')}, online={data.get('online')}")
            except Exception:
                pass
            return True
    except Exception as e:
        print(f"[FAIL]    {method} {url} -> ERROR: {e}")
        return False

print("=== Checking Backend (Port 8080) & Frontend (Port 3000) ===")
s1 = check("http://127.0.0.1:8080/")
s2 = check("http://127.0.0.1:8080/api/ai/health")
s3 = check("http://127.0.0.1:8080/api/ai/providers")
s4 = check("http://127.0.0.1:8080/api/ai/providers/test", method="POST")
s5 = check("http://127.0.0.1:8080/api/ai/config")
s6 = check("http://localhost:3000/dashboard/assistant")

all_ok = all([s1, s2, s3, s4, s5, s6])
print(f"\nOverall Endpoint Verification: {'ALL PASS' if all_ok else 'SOME FAILED'}")
sys.exit(0 if all_ok else 1)
