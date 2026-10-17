import os
import sys
import json
from playwright.sync_api import sync_playwright

VIEWPORTS = [
    {"width": 375, "height": 812, "name": "Mobile S (375x812)"},
    {"width": 768, "height": 1024, "name": "Tablet Portrait (768x1024)"},
    {"width": 1366, "height": 768, "name": "Laptop (1366x768)"},
    {"width": 1440, "height": 900, "name": "Desktop (1440x900)"},
]

SCREENSHOTS_DIR = os.path.join(os.getcwd(), "scratch", "screenshots")
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

def verify():
    print("=====================================================================", flush=True)
    print("VERIFYING HEADER NON-OVERLAP, UNIVERSAL HAMBURGER DRAWER & ALL PAGES", flush=True)
    print("=====================================================================\n", flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        print("[AUTH] Logging in at http://localhost:3000/login...", flush=True)
        page.goto("http://localhost:3000/login", wait_until="domcontentloaded", timeout=15000)
        page.wait_for_selector('input[type="email"]', timeout=10000)
        page.click('input[type="email"]')
        page.fill('input[type="email"]', "pandeyrohan130@gmail.com")
        page.press('input[type="email"]', 'Tab')
        page.fill('input[type="password"]', "FamilyHealth@2026")
        page.press('input[type="password"]', 'Tab')
        page.wait_for_selector('button[type="submit"]:not([disabled])', timeout=10000)
        page.click('button[type="submit"]')
        page.wait_for_url("**/dashboard", timeout=20000)
        page.wait_for_timeout(2500)
        print(f"[AUTH] Logged in successfully on: {page.url}\n", flush=True)

        # 1. Test viewports and non-overlap
        for vp in VIEWPORTS:
            w, h, name = vp["width"], vp["height"], vp["name"]
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(800)

            # Check overlap on desktop/laptop
            if w >= 1024:
                overlap_check = page.evaluate("""() => {
                    const profile = document.querySelector('header a[href="/dashboard/profile"]');
                    const menuBtn = document.querySelector('header button[aria-label="Open comprehensive navigation menu"]');
                    const nav = document.querySelector('header nav');
                    if (!profile || !menuBtn) return { success: false, reason: 'Elements missing' };

                    const rProfile = profile.getBoundingClientRect();
                    const rMenu = menuBtn.getBoundingClientRect();

                    // Check if profile and menu button overlap
                    const overlap = !(
                        rProfile.right <= rMenu.left ||
                        rProfile.left >= rMenu.right ||
                        rProfile.bottom <= rMenu.top ||
                        rProfile.top >= rMenu.bottom
                    );

                    return {
                        success: !overlap,
                        profileRect: { left: rProfile.left, right: rProfile.right, width: rProfile.width },
                        menuRect: { left: rMenu.left, right: rMenu.right, width: rMenu.width }
                    };
                }""")
                print(f"[{name}] Header controls collision check: {'PASS (No Overlap)' if overlap_check['success'] else 'FAIL (Overlap)'}")

            # Capture standard view screenshot
            shot_path = os.path.join(SCREENSHOTS_DIR, f"header_clean_{w}x{h}.png")
            page.screenshot(path=shot_path, full_page=False)

            # 2. Test Universal Hamburger Menu Drawer
            menu_btn = page.query_selector('button[aria-label="Open comprehensive navigation menu"]')
            if not menu_btn:
                print(f"[{name}] ERROR: Hamburger Menu button NOT FOUND!", flush=True)
                sys.exit(1)

            menu_btn.click()
            page.wait_for_timeout(500)

            # Verify drawer links exist
            drawer_check = page.evaluate("""() => {
                const required = [
                    '/dashboard',
                    '/dashboard/members',
                    '/dashboard/documents',
                    '/dashboard/documents/upload',
                    '/dashboard/medicines',
                    '/dashboard/metrics',
                    '/dashboard/timeline',
                    '/dashboard/assistant',
                    '/dashboard/emergency',
                    '/dashboard/notifications',
                    '/dashboard/profile',
                    '/dashboard/settings'
                ];
                const found = [];
                for (const path of required) {
                    const el = document.querySelector(`div[role="dialog"] a[href="${path}"], .fixed a[href="${path}"]`);
                    if (el) found.push(path);
                }
                return { total: required.length, foundCount: found.length, found };
            }""")

            print(f"[{name}] Drawer navigation index: {drawer_check['foundCount']}/{drawer_check['total']} required sections verified.")
            if drawer_check['foundCount'] < drawer_check['total']:
                print(f"[{name}] Warning: Missing links: {set(drawer_check.get('required', [])) - set(drawer_check['found'])}")

            # Capture drawer screenshot
            drawer_shot = os.path.join(SCREENSHOTS_DIR, f"drawer_open_{w}x{h}.png")
            page.screenshot(path=drawer_shot, full_page=False)

            # Test closing on Escape
            page.keyboard.press("Escape")
            page.wait_for_timeout(400)
            is_closed = page.evaluate("""() => {
                return !document.querySelector('.fixed.inset-0.z-50');
            }""")
            print(f"[{name}] Drawer close on Escape: {'PASS (Closed)' if is_closed else 'FAIL'}\n", flush=True)

        # 3. Test newly built dedicated feature pages
        test_routes = [
            "/dashboard/members",
            "/dashboard/documents/upload",
            "/dashboard/notifications",
            "/dashboard/profile",
            "/family-members",     # rewrite test
            "/medical-reports",    # rewrite test
            "/ai-assistant",       # rewrite test
        ]

        print("--- Verifying Dedicated Feature Routes & Top-Level Rewrites ---", flush=True)
        page.set_viewport_size({"width": 1440, "height": 900})
        all_routes_ok = True
        for route in test_routes:
            url = f"http://localhost:3000{route}"
            res = page.goto(url, wait_until="domcontentloaded", timeout=15000)
            page.wait_for_timeout(800)
            status = res.status if res else 0
            has_error_overlay = page.evaluate("""() => {
                const portal = document.querySelector('nextjs-portal');
                if (portal && portal.shadowRoot) {
                    return Boolean(portal.shadowRoot.querySelector('[data-nextjs-dialog], [data-nextjs-dialog-header], .nextjs-toast-errors, [role="alertdialog"]'));
                }
                return Boolean(document.querySelector('[data-nextjs-dialog-overlay], [role="alertdialog"]'));
            }""")
            page_title = page.title()
            print(f"Route: {route.ljust(30)} -> HTTP {status} | Error overlay: {has_error_overlay}", flush=True)
            if status != 200 or has_error_overlay:
                all_routes_ok = False

        print(f"\nOverall Feature Routes Verification: {'ALL PASS' if all_routes_ok else 'SOME FAILED'}")
        browser.close()
        return all_routes_ok

if __name__ == "__main__":
    ok = verify()
    sys.exit(0 if ok else 1)
