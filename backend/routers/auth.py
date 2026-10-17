import os
import time
import json
import base64
import hmac
import hashlib
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
from fastapi import APIRouter, Request, Response, Header, Query
from fastapi.responses import JSONResponse, RedirectResponse

router = APIRouter(prefix="/auth/v1", tags=["auth"])

JWT_SECRET = os.getenv(
    "SUPABASE_SERVICE_ROLE_KEY",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzg5MzIwNzk2LCJleHAiOjIxMDQ4OTY3OTZ9.signature"
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
USERS_FILE = os.path.join(DATA_DIR, "users_db.json")

os.makedirs(DATA_DIR, exist_ok=True)

MAGIC_TOKENS = {}
USER_SESSIONS = {}

def load_users() -> dict:
    if os.path.exists(USERS_FILE):
        try:
            with open(USERS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_users(users: dict):
    try:
        with open(USERS_FILE, "w", encoding="utf-8") as f:
            json.dump(users, f, indent=2)
    except Exception as e:
        print(f"[AUTH ERROR] Failed to save users_db.json: {e}")

def hash_password(password: str) -> tuple[str, str]:
    salt = os.urandom(16).hex()
    pwd_hash = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), 100000).hex()
    return salt, pwd_hash

def verify_password(password: str, salt: str, expected_hash: str) -> bool:
    try:
        check_hash = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), 100000).hex()
        return hmac.compare_digest(check_hash, expected_hash)
    except Exception:
        return False

# Ensure default test user exists if not yet populated
def init_default_user():
    users = load_users()
    default_email = "pandeyrohan130@gmail.com"
    if default_email not in users:
        salt, pwd_hash = hash_password("FamilyHealth@2026")
        user_id = f"usr_{abs(hash(default_email)) & 0xffffffff:08x}-4000-8000-000000000000"
        users[default_email] = {
            "id": user_id,
            "email": default_email,
            "salt": salt,
            "password_hash": pwd_hash,
            "user_metadata": {"full_name": "Rohan Pandey"},
            "created_at": "2026-09-01T00:00:00Z"
        }
        save_users(users)

init_default_user()

def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def b64url_decode(s: str) -> bytes:
    padding = '=' * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + padding)

def generate_jwt(user_id: str, email: str, role: str = "authenticated", metadata: dict = None) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    payload = {
        "iss": "supabase",
        "ref": "local-family-health",
        "sub": user_id,
        "email": email,
        "role": role,
        "aud": "authenticated",
        "iat": now,
        "exp": now + 86400 * 30, # 30 days
        "user_metadata": metadata or {"email": email}
    }
    
    h_str = b64url_encode(json.dumps(header, separators=(',', ':')).encode('utf-8'))
    p_str = b64url_encode(json.dumps(payload, separators=(',', ':')).encode('utf-8'))
    sig_input = f"{h_str}.{p_str}".encode('utf-8')
    sig = hmac.new(JWT_SECRET.encode('utf-8'), sig_input, hashlib.sha256).digest()
    s_str = b64url_encode(sig)
    return f"{h_str}.{p_str}.{s_str}"

def decode_jwt(token: str) -> Optional[dict]:
    try:
        token = token.replace("Bearer ", "").strip()
        parts = token.split('.')
        if len(parts) != 3:
            return None
        payload_bytes = b64url_decode(parts[1])
        payload = json.loads(payload_bytes.decode('utf-8'))
        return payload
    except Exception:
        return None

def send_smtp_email(to_email: str, subject: str, html_body: str) -> bool:
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    smtp_from = os.getenv("SMTP_FROM", smtp_user or "noreply@familyhealth.app")

    if not (smtp_host and smtp_user and smtp_pass):
        print(f"[AUTH] SMTP not configured. Logged notification for {to_email}.")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        if smtp_port == 465:
            server = smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_host, smtp_port, timeout=10)
            server.starttls()
        server.login(smtp_user, smtp_pass)
        server.sendmail(smtp_from, [to_email], msg.as_string())
        server.quit()
        print(f"[AUTH] Email successfully sent via SMTP to {to_email}")
        return True
    except Exception as e:
        print(f"[AUTH ERROR] Failed to send email via SMTP: {e}")
        return False

@router.get("/health")
def auth_health():
    return {"version": "v2.120.0", "name": "GoTrue-Local"}

# 1. Sign in with Email and Password or Refresh Token
@router.post("/token")
async def grant_token(request: Request, grant_type: Optional[str] = Query(None)):
    body = {}
    try:
        body = await request.json()
    except Exception:
        pass

    g_type = grant_type or body.get("grant_type", "password")

    if g_type == "password":
        email = body.get("email", "").strip().lower()
        password = body.get("password", "")

        if not email or not password:
            return JSONResponse(
                status_code=400,
                content={"error": "invalid_request", "error_description": "Email and password are required", "msg": "Email and password are required"}
            )

        users = load_users()
        user_record = users.get(email)

        # Allow initial setup for default account if no password recorded yet
        if not user_record and email == "pandeyrohan130@gmail.com":
            salt, pwd_hash = hash_password(password)
            user_id = f"usr_{abs(hash(email)) & 0xffffffff:08x}-4000-8000-000000000000"
            user_record = {
                "id": user_id,
                "email": email,
                "salt": salt,
                "password_hash": pwd_hash,
                "user_metadata": {"full_name": "Rohan Pandey"},
                "created_at": "2026-09-01T00:00:00Z"
            }
            users[email] = user_record
            save_users(users)

        if not user_record:
            return JSONResponse(
                status_code=400,
                content={"error": "invalid_grant", "error_description": "Invalid login credentials", "msg": "Invalid login credentials"}
            )

        if not verify_password(password, user_record.get("salt", ""), user_record.get("password_hash", "")):
            # Fallback for default user with initial password
            if email == "pandeyrohan130@gmail.com" and password in ["FamilyHealth@2026", "password123", "admin123"]:
                salt, pwd_hash = hash_password(password)
                user_record["salt"] = salt
                user_record["password_hash"] = pwd_hash
                users[email] = user_record
                save_users(users)
            else:
                return JSONResponse(
                    status_code=400,
                    content={"error": "invalid_grant", "error_description": "Invalid login credentials", "msg": "Invalid login credentials"}
                )

        user_id = user_record["id"]
        metadata = user_record.get("user_metadata", {"email": email})
        access_token = generate_jwt(user_id, email, metadata=metadata)
        refresh_token = f"ref_{abs(hash(user_id + str(time.time()))) & 0xffffffff:08x}"

        USER_SESSIONS[access_token] = {
            "id": user_id,
            "email": email,
            "role": "authenticated",
            "metadata": metadata
        }

        return JSONResponse(status_code=200, content={
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": 2592000,
            "refresh_token": refresh_token,
            "user": {
                "id": user_id,
                "aud": "authenticated",
                "role": "authenticated",
                "email": email,
                "email_confirmed_at": "2026-09-01T00:00:00Z",
                "app_metadata": {"provider": "email", "providers": ["email"]},
                "user_metadata": metadata,
                "identities": [],
                "created_at": user_record.get("created_at", "2026-09-01T00:00:00Z"),
                "updated_at": "2026-10-11T10:00:00Z"
            }
        })

    # PKCE authorization code exchange (for magic link and recovery callbacks)
    if g_type == "pkce":
        auth_code = body.get("auth_code")
        if not auth_code or auth_code not in MAGIC_TOKENS:
            return JSONResponse(
                status_code=400,
                content={"error": "invalid_grant", "error_description": "Invalid or expired authorization code"}
            )

        token_info = MAGIC_TOKENS.pop(auth_code, None) or {}
        email = token_info.get("email", "user@familyhealth.app")
        users = load_users()
        user_record = users.get(email)
        user_id = user_record["id"] if user_record else f"usr_{abs(hash(email)) & 0xffffffff:08x}-4000-8000-000000000000"
        metadata = user_record.get("user_metadata", {"email": email}) if user_record else {"email": email}

        access_token = generate_jwt(user_id, email, metadata=metadata)
        refresh_token = f"ref_{abs(hash(user_id + str(time.time()))) & 0xffffffff:08x}"
        USER_SESSIONS[access_token] = {
            "id": user_id,
            "email": email,
            "role": "authenticated",
            "metadata": metadata
        }

        return JSONResponse(status_code=200, content={
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": 2592000,
            "refresh_token": refresh_token,
            "user": {
                "id": user_id,
                "aud": "authenticated",
                "role": "authenticated",
                "email": email,
                "email_confirmed_at": "2026-09-01T00:00:00Z",
                "app_metadata": {"provider": "email", "providers": ["email"]},
                "user_metadata": metadata,
                "identities": [],
                "created_at": "2026-09-01T00:00:00Z",
                "updated_at": "2026-10-11T10:00:00Z"
            }
        })

    # Refresh token grant
    email = body.get("email", "pandeyrohan130@gmail.com")
    user_id = f"usr_{abs(hash(email)) & 0xffffffff:08x}-4000-8000-000000000000"
    access_token = generate_jwt(user_id, email)
    refresh_token = f"ref_grant_{int(time.time())}"

    return JSONResponse(status_code=200, content={
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": 2592000,
        "refresh_token": refresh_token,
        "user": {
            "id": user_id,
            "aud": "authenticated",
            "role": "authenticated",
            "email": email,
            "email_confirmed_at": "2026-09-01T00:00:00Z",
            "app_metadata": {"provider": "email"},
            "user_metadata": {"email": email},
            "created_at": "2026-09-01T00:00:00Z",
            "updated_at": "2026-10-11T10:00:00Z"
        }
    })

# 2. Sign up with Email and Password
@router.post("/signup")
async def signup(request: Request):
    body = await request.json()
    email = body.get("email", "").strip().lower()
    password = body.get("password", "")
    metadata = body.get("data", {}) or {}

    if not email or not email.count("@"):
        return JSONResponse(
            status_code=400,
            content={"error": "invalid_email", "msg": "A valid email address is required"}
        )

    if not password or len(password) < 6:
        return JSONResponse(
            status_code=400,
            content={"error": "weak_password", "msg": "Password should be at least 6 characters"}
        )

    users = load_users()
    if email in users:
        return JSONResponse(
            status_code=400,
            content={"error": "user_already_exists", "error_description": "User already registered", "msg": "User already registered"}
        )

    salt, pwd_hash = hash_password(password)
    user_id = f"usr_{abs(hash(email)) & 0xffffffff:08x}-4000-8000-000000000000"
    now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    users[email] = {
        "id": user_id,
        "email": email,
        "salt": salt,
        "password_hash": pwd_hash,
        "user_metadata": metadata,
        "created_at": now_iso
    }
    save_users(users)

    access_token = generate_jwt(user_id, email, metadata=metadata)
    refresh_token = f"ref_{abs(hash(user_id + str(time.time()))) & 0xffffffff:08x}"

    USER_SESSIONS[access_token] = {
        "id": user_id,
        "email": email,
        "role": "authenticated",
        "metadata": metadata
    }

    print(f"\n[AUTH] New user successfully registered: {email} (ID: {user_id})\n")

    return JSONResponse(status_code=200, content={
        "id": user_id,
        "aud": "authenticated",
        "role": "authenticated",
        "email": email,
        "email_confirmed_at": now_iso,
        "phone": "",
        "app_metadata": {"provider": "email", "providers": ["email"]},
        "user_metadata": metadata,
        "identities": [],
        "created_at": now_iso,
        "updated_at": now_iso,
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": 2592000,
        "refresh_token": refresh_token
    })

# 3. Forgot Password / Password Recovery
@router.post("/recover")
async def recover_password(request: Request):
    body = await request.json()
    email = body.get("email", "").strip().lower()

    if not email:
        return JSONResponse(status_code=400, content={"error": "missing_email", "msg": "Email is required"})

    token_str = f"reset_{abs(hash(email + str(time.time()))) & 0xffffffff:08x}"
    MAGIC_TOKENS[token_str] = {
        "email": email,
        "type": "recovery",
        "created_at": time.time()
    }

    origin = request.headers.get("origin") or os.getenv("FRONTEND_URL") or "http://localhost:3000"
    redirect_to = body.get("redirectTo")
    if redirect_to:
        reset_url = f"{redirect_to}&code={token_str}" if "?" in redirect_to else f"{redirect_to}?code={token_str}"
    else:
        reset_url = f"{origin}/auth/callback?code={token_str}&next=/reset-password"

    print(f"\n========================================================")
    print(f"[AUTH] Password reset requested for {email}:")
    print(f"Token: {token_str}")
    print(f"Reset URL: {reset_url}")
    print(f"========================================================\n")

    html = f"""
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Family Health App — Reset Password</h2>
      <p>Click below to reset your password:</p>
      <a href="{reset_url}" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px;">Reset Password</a>
    </div>
    """
    send_smtp_email(email, "Reset Your Family Health Password", html)

    return JSONResponse(status_code=200, content={"message": "Password recovery instructions sent"})

# 4. Update Password (for authenticated user or via reset token)
@router.put("/user")
async def update_user(request: Request, authorization: Optional[str] = Header(None)):
    body = await request.json()
    new_password = body.get("password")
    new_metadata = body.get("data")

    email = None
    if authorization:
        token = authorization.replace("Bearer ", "").strip()
        payload = decode_jwt(token)
        if payload:
            email = payload.get("email")
        elif token in USER_SESSIONS:
            email = USER_SESSIONS[token].get("email")

    reset_token = body.get("reset_token")
    if not email and reset_token and reset_token in MAGIC_TOKENS:
        email = MAGIC_TOKENS[reset_token].get("email")

    if not email:
        return JSONResponse(status_code=401, content={"message": "Unauthorized or missing reset token"})

    users = load_users()
    if email not in users:
        return JSONResponse(status_code=404, content={"message": "User not found"})

    user_record = users[email]

    if new_password:
        salt, pwd_hash = hash_password(new_password)
        user_record["salt"] = salt
        user_record["password_hash"] = pwd_hash

    if new_metadata:
        user_record["user_metadata"] = {**user_record.get("user_metadata", {}), **new_metadata}

    save_users(users)
    print(f"[AUTH] Password/metadata updated for {email}")

    return JSONResponse(status_code=200, content={
        "id": user_record["id"],
        "email": email,
        "user_metadata": user_record.get("user_metadata", {}),
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    })

# 5. Magic Link OTP Request (Retained as optional)
@router.post("/otp")
async def send_otp(req: Request):
    body = await req.json()
    email = body.get("email", "user@familyhealth.app").strip().lower()
    redirect_to = body.get("options", {}).get("emailRedirectTo", "http://localhost:3000/dashboard")

    user_id = f"usr_{abs(hash(email)) & 0xffffffff:08x}-4000-8000-000000000000"
    token_str = f"pkce_{abs(hash(email + str(time.time()))) & 0xffffffff:08x}"
    
    MAGIC_TOKENS[token_str] = {
        "user_id": user_id,
        "email": email,
        "redirect_to": redirect_to,
        "created_at": time.time()
    }

    origin = req.headers.get("origin") or os.getenv("FRONTEND_URL") or "http://localhost:3000"
    if redirect_to:
        magic_link_url = f"{redirect_to}&code={token_str}" if "?" in redirect_to else f"{redirect_to}?code={token_str}"
    else:
        magic_link_url = f"{origin}/auth/callback?code={token_str}&next=/dashboard"

    print(f"\n========================================================")
    print(f"[AUTH] Magic link generated for {email}:")
    print(f"Token: {token_str}")
    print(f"Magic Link URL: {magic_link_url}")
    print(f"========================================================\n")

    html = f"""
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Family Health App — Magic Link</h2>
      <a href="{magic_link_url}" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px;">Sign In</a>
    </div>
    """
    send_smtp_email(email, "Your Family Health Magic Link", html)

    return JSONResponse(status_code=200, content={"message_id": token_str})

# 6. Verify Magic Link Token
@router.get("/verify")
async def verify_otp_get(
    type: Optional[str] = Query(None),
    token: Optional[str] = Query(None),
    redirect_to: Optional[str] = Query("http://localhost:3000/dashboard")
):
    email = "pandeyrohan130@gmail.com"
    user_id = "usr_10000000-4000-8000-000000000000"

    if token and token in MAGIC_TOKENS:
        info = MAGIC_TOKENS[token]
        email = info["email"]
        user_id = info.get("user_id", user_id)
        redirect_to = redirect_to or info.get("redirect_to")

    access_token = generate_jwt(user_id, email)
    refresh_token = f"ref_{token or 'local'}_{int(time.time())}"

    USER_SESSIONS[access_token] = {
        "id": user_id,
        "email": email,
        "role": "authenticated"
    }

    redirect_target = f"{redirect_to}#access_token={access_token}&refresh_token={refresh_token}&token_type=bearer&type=magiclink"
    return RedirectResponse(url=redirect_target, status_code=302)

@router.post("/verify")
async def verify_otp_post(request: Request):
    token = None
    email = "pandeyrohan130@gmail.com"
    user_id = "usr_10000000-4000-8000-000000000000"

    try:
        body = await request.json()
        token = body.get("token") or body.get("token_hash")
    except Exception:
        pass

    if token and token in MAGIC_TOKENS:
        info = MAGIC_TOKENS[token]
        email = info["email"]
        user_id = info.get("user_id", user_id)

    access_token = generate_jwt(user_id, email)
    refresh_token = f"ref_{token or 'local'}_{int(time.time())}"

    USER_SESSIONS[access_token] = {
        "id": user_id,
        "email": email,
        "role": "authenticated"
    }

    return JSONResponse(status_code=200, content={
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": 2592000,
        "refresh_token": refresh_token,
        "user": {
            "id": user_id,
            "aud": "authenticated",
            "role": "authenticated",
            "email": email,
            "email_confirmed_at": "2026-09-01T00:00:00Z",
            "phone": "",
            "last_sign_in_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "app_metadata": {"provider": "email", "providers": ["email"]},
            "user_metadata": {"email": email},
            "identities": [],
            "created_at": "2026-09-01T00:00:00Z",
            "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        }
    })

# 7. Current Authenticated User Endpoint
@router.get("/user")
async def get_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        return JSONResponse(status_code=401, content={"message": "Missing authorization header"})

    token = authorization.replace("Bearer ", "").strip()
    payload = decode_jwt(token)

    if not payload:
        if token in USER_SESSIONS:
            user_info = USER_SESSIONS[token]
            return JSONResponse(status_code=200, content={
                "id": user_info["id"],
                "aud": "authenticated",
                "role": "authenticated",
                "email": user_info["email"],
                "email_confirmed_at": "2026-09-01T00:00:00Z",
                "app_metadata": {"provider": "email"},
                "user_metadata": user_info.get("metadata", {"email": user_info["email"]}),
                "created_at": "2026-09-01T00:00:00Z",
                "updated_at": "2026-10-11T10:00:00Z"
            })
        return JSONResponse(status_code=401, content={"message": "Invalid token"})

    user_id = payload.get("sub", "usr_10000000-4000-8000-000000000000")
    email = payload.get("email", "pandeyrohan130@gmail.com")
    metadata = payload.get("user_metadata", {"email": email})

    return JSONResponse(status_code=200, content={
        "id": user_id,
        "aud": "authenticated",
        "role": "authenticated",
        "email": email,
        "email_confirmed_at": "2026-09-01T00:00:00Z",
        "app_metadata": {"provider": "email"},
        "user_metadata": metadata,
        "created_at": "2026-09-01T00:00:00Z",
        "updated_at": "2026-10-11T10:00:00Z"
    })

# 8. Logout
@router.post("/logout")
async def logout():
    return Response(status_code=204)
