"""Smoke test a local dev or production preview using Python Playwright and Chrome."""

import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
if urlparse(url).hostname not in ("localhost", "127.0.0.1", "::1"):
    raise ValueError("Run against a local build only")


def check(browser, mode, width, height):
    errors = []
    page = browser.new_page(
        viewport={"width": width, "height": height},
        reduced_motion="reduce",
        is_mobile=width < 600,
        has_touch=width < 600,
    )
    page.on("pageerror", lambda error: errors.append(str(error)))
    if mode == "lightweight":
        page.route("**/*.glb*", lambda route: route.abort())
    if mode == "plan":
        page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
            return type.includes('webgl') ? null : get.call(this, type, ...rest)
          }""")
    page.goto(url, wait_until="networkidle")
    if mode != "plan":
        page.locator(f'.map-canvas[data-model="{mode}"]').wait_for()
    else:
        assert not page.locator(".map-canvas[data-model]").count()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.get_by_role("button", name="一期", exact=True).click()
    page.locator('input[type="search"]').fill("C7")
    page.locator(".place-row").first.click()
    page.locator(".detail-source summary").click()
    assert "6 层" in page.locator(".place-detail").inner_text()
    assert page.locator('a[href*="9463935.pdf"]').count() == 1
    page.locator(".focus-button").click()
    page.locator(".detail-back").click()
    page.locator('input[type="search"]').fill("")
    page.get_by_role("button", name="二期", exact=True).click()
    page.locator(".place-row").filter(has_text="C-11").first.click()
    details = page.locator(".place-detail").inner_text()
    assert "已完工" in details and "28.5" in details
    assert not errors, errors
    print(width, mode, "OK")
    page.close()


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True, args=["--enable-unsafe-swiftshader"])
    check(browser, "blender", 1440, 900)
    check(browser, "blender", 390, 844)
    check(browser, "lightweight", 1440, 900)
    check(browser, "plan", 1440, 900)
    browser.close()
