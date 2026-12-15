"""Optional local smoke test after Docker startup. Requires Python Playwright and Chrome."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent / "dist"
URL = "http://localhost:3000/"


def luminance(rgb):
    channels = [int(n) / 255 for n in re.findall(r"\d+", rgb)]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in channels]
    return sum(v * k for v, k in zip(linear, (.2126, .7152, .0722)))


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    for width in (360, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 960}, locale="vi-VN")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        response = page.goto(URL)
        assert response.status == 200 and response.body() == (OUT / "index.html").read_bytes()
        assert page.request.get(URL + "registry.json").status == 404
        assert page.request.get(URL + "all-components.html").status == 404
        assert page.locator("section.item").count() == 24
        assert page.locator("details.source").count() == 24
        assert "get-component.mjs" not in page.content()
        assert page.locator("#guide").count() == 1
        assert not page.locator("[id]").evaluate_all(
            "(xs) => xs.map(el => el.id).filter((id, i, all) => all.indexOf(id) !== i)"
        ), "duplicate IDs"
        page.screenshot(path=OUT / f"preview-{width}.png")
        page.keyboard.press("Tab")
        assert page.locator("a.skip:focus-visible").count() == 1
        page.keyboard.press("Enter")
        assert page.url.endswith("#main")
        trigger = page.locator('[popovertarget="sc-create"]:visible').first
        trigger.focus()
        page.keyboard.press("Enter")
        assert page.locator("#sc-create").is_visible()
        page.keyboard.press("Escape")
        assert not page.locator("#sc-create").is_visible()
        page.locator("details.states summary").focus()
        page.keyboard.press("Enter")
        for state in ("Đang tải", "Có lỗi", "Trống", "Thành công", "14/12/2026", "1.250"):
            assert state in page.locator("body").inner_text(), state
        if not page.locator('a[href="#button-primary"]:visible').count():
            page.locator("details.catalog summary").focus()
            page.keyboard.press("Enter")
        page.locator('a[href="#button-primary"]:visible').first.focus()
        page.keyboard.press("Enter")
        assert page.url.endswith("#button-primary")
        assert page.locator("#button-primary").is_visible()
        for selector in ("#button-primary button", "#button-secondary button", ":root"):
            colors = page.locator(selector).first.evaluate(
                "e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]"
            )
            dark, light = sorted(map(luminance, colors))
            assert (light + .05) / (dark + .05) >= 4.5, (selector, colors)
        button = page.locator("#button-primary button").first
        button.focus()
        assert button.evaluate("e => e.matches(':focus-visible') && getComputedStyle(e).outlineStyle !== 'none'")
        assert "Escape" in page.locator("#modal-dialog .note").inner_text()
        page.screenshot(path=OUT / f"button-{width}.png")
        page.locator("main h1").first.evaluate("(el) => el.textContent = 'DựÁn'.repeat(80)")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"overflow at {width}"
        assert not errors, errors
        print(f"{width}px: 24 samples, 4 states, locale, keyboard, popover, long heading, static-only OK")
        page.close()
    browser.close()
