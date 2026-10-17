import os, shutil, re, json, base64

temp_dir = os.environ.get('TEMP', 'C:\\Users\\pande\\AppData\\Local\\Temp')
target_ref = 'izyqqegyhlwvdisutyhl'

def check_string(s, src):
    # Check for JWTs
    jwts = re.findall(r'eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}', s)
    for jwt in jwts:
        try:
            parts = jwt.split('.')
            payload_str = base64.urlsafe_b64decode(parts[1] + '===').decode('utf-8', errors='ignore')
            payload = json.loads(payload_str)
            if payload.get('ref') == target_ref or target_ref in str(payload):
                print(f"[FOUND JWT for {target_ref} in {src}]:")
                print("Role:", payload.get('role'))
                print("JWT:", jwt)
        except Exception as e:
            pass

    # Check for publishable/anon keys starting with sb_publishable_
    sb_keys = re.findall(r'sb_publishable_[a-zA-Z0-9_-]+', s)
    for k in sb_keys:
        print(f"[FOUND sb_publishable key in {src}]:", k)

search_paths = [
    os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default'),
    os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default'),
    os.path.expanduser('~\\.gemini'),
    os.path.expanduser('~\\Documents')
]

for base in search_paths:
    if not os.path.exists(base):
        continue
    for root, dirs, files in os.walk(base):
        if 'node_modules' in root or '.git' in root or '.next' in root:
            continue
        for f in files:
            fpath = os.path.join(root, f)
            try:
                size = os.path.getsize(fpath)
                if size > 0 and size < 10000000:
                    tpath = os.path.join(temp_dir, 'scan_tmp_fast')
                    try:
                        shutil.copyfile(fpath, tpath)
                        with open(tpath, 'rb') as fp:
                            content = fp.read().decode('latin1', errors='ignore')
                            if target_ref in content or 'eyJ' in content or 'sb_publishable' in content:
                                check_string(content, fpath)
                    except Exception:
                        pass
            except Exception:
                pass
