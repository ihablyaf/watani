"""Vérifie les limites de résolution et la continuité du cadrage sur mobile."""
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright, expect


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 850}, is_mobile=True, has_touch=True)
    page.set_default_timeout(45000)
    page.goto("http://localhost:4200")

    def choose(label):
        page.get_by_text(label, exact=True).last.click()

    choose("Carte")
    page.get_by_label("Rechercher un territoire").last.fill("Marrakech")
    choose("Marrakech")
    frame = page.frame_locator("iframe").last
    frame.locator("#msg").wait_for(state="hidden")
    frame.locator("canvas").tap(position={"x": 175, "y": 190})
    frame.locator(".maplibregl-marker").wait_for()
    # Capture the outbound request locally without contacting Google.
    page.evaluate("window.open=url=>{window.lastUrl=url; return {}}")
    for mode in ["Satellite", "2018", "Comparer"]:
        choose(mode)
        detail = frame.locator("#detail")
        detail.wait_for()
        zoom = frame.locator(".maplibregl-ctrl-zoom-in").first
        expect(zoom).to_be_disabled()
        frame.locator("#tilt").click()
        page.wait_for_timeout(750)
        expect(zoom).to_be_disabled()
        frame.locator("#tilt").click()
        page.wait_for_timeout(750)
        if frame.locator("#msg").is_visible():
            frame.locator("#msg").click()
        frame.locator("#external").click()
        page.wait_for_function("!!window.lastUrl")
        query = parse_qs(urlparse(page.evaluate("window.lastUrl")).query)
        assert query["basemap"] == ["satellite"]
        assert query["zoom"] == ["18"]
        lat, lng = map(float, query["center"][0].split(","))
        assert 31 < lat < 32 and -9 < lng < -7
        page.evaluate("window.lastUrl=null")
        frame.locator("#streetView").click()
        detail.wait_for(state="detached")
        frame.locator("#msg").wait_for(state="hidden")
        expect(zoom).to_be_enabled()
        html = page.locator("iframe").last.get_attribute("srcdoc")
        assert f'"center":[{lng},{lat}],"zoom":16' in html
        print(mode, "OK")
    browser.close()
