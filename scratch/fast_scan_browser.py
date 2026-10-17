import os, shutil, re, json, base64

temp_dir = os.environ.get('TEMP', 'C:\\Users\\pande\\AppData\\Local\\Temp')
target_ref = 'izyqqegyhlwvdisutyhl'

def check_file(fpath):
    try:
        size = os.path.getsize(fpath)
        if size == 0 or size > 20000000:
            return
        tpath = os.path.join(temp_dir, 'fast_scan_tmp')
        shutil.copyfile(fpath, tpath)
        with open(tpath, 'rb') as fp:
            content = fp.read().decode('latin1', errors='ignore')
            
            # Search for JWTs
            jwts = re.findall(r'eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}', content)
            for jwt in jwts:
                try:
                    parts = jwt.split('.')
                    payload_str = base64.urlsafe_b64decode(parts[1] + '===').decode('utf-8', errors='ignore')
                    payload = json.loads(payload_str)
                    if payload.get('ref') == target_ref or target_ref in str(payload):
                        print(f"!!! FOUND TARGET JWT in {fpath} !!!")
                        print("Role:", payload.get('role'))
                        print("JWT:", jwt)
                    elif payload.get('iss') == 'supabase':
                        print(f"Found other Supabase JWT (ref: {payload.get('ref')}) in {fpath}")
                except Exception:
                    pass

            # Search for publishable/anon keys
            sb_keys = re.findall(r'sb_publishable_[a-zA-Z0-9_-]+', content)
            if sb_keys:
                print(f"Found sb_publishable keys in {fpath}:", set(sb_keys))
                
            # Search for any URL matching izyqqegyhlwvdisutyhl
            if target_ref in content:
                urls = re.findall(r'https?://[^\s"\'<>)]*' + target_ref + r'[^\s"\'<>)]*', content)
                if urls:
                    print(f"Found URLs matching {target_ref} in {fpath}:", set(urls))
    except Exception as e:
        pass

dirs_to_scan = [
    os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\IndexedDB'),
    os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Local Storage'),
    os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default\\IndexedDB'),
    os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default\\Local Storage')
]

for d in dirs_to_scan:
    if os.path.exists(d):
        for root, _, files in os.walk(d):
            for f in files:
                check_file(os.path.join(root, f))
