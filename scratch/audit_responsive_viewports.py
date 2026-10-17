import os
import sys
import json
from playwright.sync_api import sync_playwright

VIEWPORTS = [
    {"width": 320, "height": 640, "name": "Mobile XS (320x640)"},
    {"width": 375, "height": 812, "name": "Mobile S (375x812)"},
    {"width": 430, "height": 932, "name": "Mobile M (430x932)"},
    {"width": 768, "height": 1024, "name": "Tablet Portrait (768x1024)"},
    {"width": 1024, "height": 768, "name": "Tablet Landscape (1024x768)"},
    {"width": 1366, "height": 768, "name": "Laptop (1366x768)"},
    {"width": 1440, "height": 900, "name": "Desktop (1440x900)"},
    {"width": 1920, "height": 1080, "name": "FHD Monitor (1920x1080)"},
]

SCREENSHOTS_DIR = os.path.join(os.getcwd(), "scratch", "screenshots")
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

def run_audit():
    print("=====================================================================", flush=True)
    print("FAMILY HEALTH APP — RESPONSIVE MULTI-VIEWPORT AUDIT (8 RESOLUTIONS)", flush=True)
    print("=====================================================================\n", flush=True)

    results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        print("[AUTH] Navigating to http://localhost:3000/login...", flush=True)
        page.goto("http://localhost:3000/login", wait_until="domcontentloaded", timeout=15000)

        # Wait for input
        print("[AUTH] Waiting for login form...", flush=True)
        page.wait_for_selector('input[type="email"]', timeout=10000)

        print("[AUTH] Filling email & password...", flush=True)
        page.click('input[type="email"]')
        page.fill('input[type="email"]', "pandeyrohan130@gmail.com")
        page.press('input[type="email"]', 'Tab')
        page.fill('input[type="password"]', "FamilyHealth@2026")
        page.press('input[type="password"]', 'Tab')

        print("[AUTH] Waiting for Sign In button to be enabled...", flush=True)
        page.wait_for_selector('button[type="submit"]:not([disabled])', timeout=10000)
        page.click('button[type="submit"]')

        print("[AUTH] Waiting for redirect to /dashboard...", flush=True)
        page.wait_for_url("**/dashboard", timeout=20000)
        page.wait_for_timeout(2500)
        print(f"[AUTH] Successfully landed on: {page.url}\n", flush=True)

        # Now test each viewport
        for vp in VIEWPORTS:
            w, h = vp["width"], vp["height"]
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(1000)

            # Evaluate scroll metrics
            metrics = page.evaluate("""() => {
                const docW = document.documentElement.scrollWidth;
                const bodyW = document.body.scrollWidth;
                const winW = window.innerWidth;
                const maxW = Math.max(docW, bodyW);
                const overflow = Math.max(0, maxW - winW);

                const culprits = [];
                const all = document.querySelectorAll('*');
                all.forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.right > winW + 1) {
                        culprits.push({
                            tag: el.tagName.toLowerCase(),
                            className: (el.className || '').toString().slice(0, 60),
                            right: Math.round(r.right),
                            excess: Math.round(r.right - winW)
                        });
                    }
                });

                return {
                    winW,
                    maxW,
                    overflow,
                    culprits: culprits.slice(0, 3)
                };
            }""")

            shot_path = os.path.join(SCREENSHOTS_DIR, f"dashboard_{w}x{h}.png")
            page.screenshot(path=shot_path, full_page=False)

            has_overflow = metrics["overflow"] > 0
            status = "FAIL" if has_overflow else "PASS"
            results.append({
                "viewport": vp["name"],
                "width": w,
                "height": h,
                "inner_w": metrics["winW"],
                "scroll_w": metrics["maxW"],
                "overflow": metrics["overflow"],
                "status": status,
                "culprits": metrics["culprits"],
                "screenshot": shot_path,
            })

            culprit_info = ""
            if metrics["culprits"]:
                culprit_info = f" | Culprits: {[c['tag'] + ' (+' + str(c['excess']) + 'px)' for c in metrics['culprits']]}"
            print(f"[{status}] {vp['name']:<28} | Viewport: {w}px | ScrollWidth: {metrics['maxW']}px | Overflow: {metrics['overflow']}px{culprit_info}", flush=True)

        # Capture other subpages at 1440x900 for visual quality check
        print("\n--- Capturing subpages at 1440x900 ---", flush=True)
        subpages = [
            ("documents", "http://localhost:3000/dashboard/documents"),
            ("medicines", "http://localhost:3000/dashboard/medicines"),
            ("metrics", "http://localhost:3000/dashboard/metrics"),
            ("timeline", "http://localhost:3000/dashboard/timeline"),
            ("assistant", "http://localhost:3000/dashboard/assistant"),
            ("emergency", "http://localhost:3000/dashboard/emergency"),
            ("settings", "http://localhost:3000/dashboard/settings"),
        ]

        for name, url in subpages:
            try:
                page.goto(url, wait_until="domcontentloaded", timeout=15000)
                page.wait_for_timeout(1500)
                shot = os.path.join(SCREENSHOTS_DIR, f"page_{name}_1440x900.png")
                page.screenshot(path=shot, full_page=False)
                print(f"[SCREENSHOT] Saved: {shot}", flush=True)
            except Exception as e:
                print(f"[WARN] Failed to capture {name}: {e}", flush=True)

        browser.close()

    print("\n=====================================================================", flush=True)
    print("SUMMARY RESULTS TABLE:", flush=True)
    print("=====================================================================", flush=True)
    print(f"{'Viewport':<30} | {'Inner W':<8} | {'Scroll W':<8} | {'Overflow':<8} | {'Status'}", flush=True)
    print("-" * 70, flush=True)
    all_pass = True
    for r in results:
        if r["status"] != "PASS":
            all_pass = False
        print(f"{r['viewport']:<30} | {r['inner_w']:<8} | {r['scroll_w']:<8} | {r['overflow']:<8} | {r['status']}", flush=True)

    print("-" * 70, flush=True)
    print(f"ALL VIEWPORTS PASS: {all_pass}", flush=True)

    summary_file = os.path.join(SCREENSHOTS_DIR, "audit_summary.json")
    with open(summary_file, "w") as f:
        json.dump(results, f, indent=2)
    print(f"Detailed audit results saved to: {summary_file}", flush=True)

    return 0 if all_pass else 1

if __name__ == "__main__":
    sys.exit(run_audit())
