import os, re, json, base64

def scan_file(fpath):
    try:
        if not (fpath.endswith('.log') or fpath.endswith('.ldb') or fpath.endswith('.sqlite') or 'History' in fpath):
            return
        with open(fpath, 'rb') as fp:
            content = fp.read().decode('latin1', errors='ignore')
            
            jwts = re.findall(r'eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}', content)
            for jwt in set(jwts):
                try:
                    parts = jwt.split('.')
                    payload_str = base64.urlsafe_b64decode(parts[1] + '===').decode('utf-8', errors='ignore')
                    payload = json.loads(payload_str)
                    print(f"File: {fpath}")
                    print("  Payload:", payload)
                    print("  JWT:", jwt)
                except Exception:
                    pass
    except Exception:
        pass

dirs = [
    os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\IndexedDB'),
    os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Local Storage'),
    os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default\\IndexedDB'),
    os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default\\Local Storage')
]

for d in dirs:
    if os.path.exists(d):
        for root, _, files in os.walk(d):
            for f in files:
                scan_file(os.path.join(root, f))
