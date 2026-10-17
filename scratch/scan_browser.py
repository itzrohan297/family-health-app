import os, shutil, re

temp_dir = os.environ.get('TEMP', 'C:\\Users\\pande\\AppData\\Local\\Temp')

browsers = [
    ('Chrome', os.path.expanduser('~\\AppData\\Local\\Google\\Chrome\\User Data\\Default')),
    ('Edge', os.path.expanduser('~\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default'))
]

for browser, path in browsers:
    for fname in ['History', 'Web Data', 'Network\\Cookies', 'Preferences']:
        fpath = os.path.join(path, fname)
        if os.path.exists(fpath):
            temp_path = os.path.join(temp_dir, f"{browser}_{fname.replace('\\', '_')}")
            try:
                shutil.copyfile(fpath, temp_path)
                with open(temp_path, 'rb') as f:
                    content = f.read().decode('latin1', errors='ignore')
                    matches = set(re.findall(r'https://[a-z0-9-]+\.supabase\.(?:co|com)[^\s"\'<>)]*', content))
                    if matches:
                        print(f'[{browser}] Found in {fname}:', matches)
                    refs = set(re.findall(r'[a-z0-9]{20}\.supabase\.co', content))
                    if refs:
                        print(f'[{browser}] Found refs in {fname}:', refs)
            except Exception as e:
                print(f'[{browser}] Error reading {fname}:', e)
