#!/usr/bin/env python3
"""
Automated Verification, Git Sync, and Vercel Deployment Script
Performs:
1. TypeScript & Next.js production build verification
2. Authentication test suite execution
3. Git diff & secret exclusion safety audit
4. Commit to branch main
5. Push to origin/main
6. Vercel deployment status tracking and reporting
"""

import subprocess
import sys
import os
import time
import json

FORBIDDEN_PATTERNS = [".env", ".env.local", ".key", ".pem", "service_role", "users_db.json", ".db", ".sqlite"]

def run_step(cmd, cwd=None, description=""):
    print(f"\n[STEP] {description}...")
    print(f"       Command: {cmd}")
    res = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"\n[FAILED] {description}")
        if res.stdout:
            print("STDOUT:", res.stdout[-1500:])
        if res.stderr:
            print("STDERR:", res.stderr[-1500:])
        return False, res.stdout, res.stderr
    print(f"[PASSED] {description}")
    return True, res.stdout, res.stderr

def main():
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    frontend_dir = os.path.join(root_dir, "frontend")

    commit_msg = sys.argv[1] if len(sys.argv) > 1 else "fix(auth): sanitize Supabase project URLs, normalize environment variables, and update production allowlist"

    # Step 1: Run Next.js build and TypeScript type check
    ok, stdout, _ = run_step("npm run build", cwd=frontend_dir, description="Frontend Next.js Build & TypeScript Check")
    if not ok:
        print("\nERROR: Build checks failed. Aborting sync.")
        sys.exit(1)

    # Step 2: Run Auth Regression Test Suite
    test_script = os.path.join(root_dir, "scratch", "test_auth_real.py")
    if os.path.exists(test_script):
        ok, _, _ = run_step(f"python {test_script}", cwd=root_dir, description="Authentication Regression Test Suite")
        if not ok:
            print("\nERROR: Authentication regression tests failed. Aborting sync.")
            sys.exit(1)

    # Step 3: Git Safety Check (Never commit secrets)
    ok, status_out, _ = run_step("git status --short", cwd=root_dir, description="Audit Git Status for Secrets")
    staged_files = status_out.splitlines()
    for line in staged_files:
        line_clean = line.strip()
        for forbidden in FORBIDDEN_PATTERNS:
            if forbidden in line_clean and not line_clean.endswith(".example") and not line_clean.endswith(".py"):
                print(f"\nCRITICAL SECURITY ALERT: Potential secret file detected in git status: {line_clean}")
                print("Aborting push to protect credentials.")
                sys.exit(1)

    # Step 4: Stage safe files & commit
    run_step("git add frontend/src/ scripts/ .gitignore", cwd=root_dir, description="Stage Safe Source Files")
    run_step(f'git commit -m "{commit_msg}"', cwd=root_dir, description="Commit Changes to Local Branch")

    # Step 5: Push to origin/main
    ok, push_out, push_err = run_step("git push origin main", cwd=root_dir, description="Push to GitHub origin/main")
    if not ok:
        print("\nERROR: Git push failed.")
        sys.exit(1)

    # Step 6: Check Vercel Deployment Status
    print("\n[STEP] Querying Vercel Deployment Status...")
    time.sleep(3) # Wait for Vercel webhook trigger
    ok, vercel_out, _ = run_step("vercel ls --prod", cwd=root_dir, description="Inspect Vercel Production Deployments")
    if ok:
        print("\n=== LATEST VERCEL PRODUCTION DEPLOYMENT ===")
        lines = vercel_out.splitlines()
        for l in lines[:10]:
            print("  ", l)

    print("\n=======================================================")
    print("✓ VERIFICATION, SYNC, AND DEPLOYMENT PIPELINE COMPLETE")
    print("=======================================================\n")

if __name__ == "__main__":
    main()
