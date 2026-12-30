"""Recette en ligne de la carte avec Edge sur un écran mobile."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge",args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":390,"height":850},is_mobile=True,has_touch=True)
    page.goto("http://localhost:4200")
    page.get_by_text("Carte",exact=True).last.click()
    frame = page.frame_locator("iframe").last
    def wait_map():
        frame.locator("canvas").wait_for()
        frame.locator("#msg").wait_for(state="hidden",timeout=40000)
        assert frame.locator("canvas").evaluate(
            "() => maplibregl.getRTLTextPluginStatus()"
        ) == "loaded", "Le rendu des noms arabes est indisponible"
    wait_map()
    frame.locator("canvas").tap(position={"x":208,"y":128})
    page.get_by_text("Région",exact=False).filter(has_not_text="12 régions").first.wait_for(timeout=12000)
    wait_map()
    page.get_by_label("Rechercher un territoire").last.fill("Marrakech")
    page.get_by_text("Marrakech",exact=True).last.click()
    wait_map()
    frame.locator("canvas").tap(position={"x":175,"y":190})
    page.get_by_text("Repère ·",exact=False).last.wait_for()
    wait_map()
    frame.locator(".maplibregl-marker").wait_for()
    print("Carte et repère validés")
    browser.close()
