"""Connexion aux huit profils de démonstration sans modifier les dossiers."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import re

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge")
    page = browser.new_page(viewport={"width":390,"height":875}, has_touch=True, is_mobile=True)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(15000)
    def click(text):
        page.get_by_text(text,exact=True).last.click()
    page.goto("http://localhost:4200")
    for i in range(8):
        click("Comptes connectés à Casablanca")
        buttons=page.get_by_role("button",name=re.compile("^Se connecter · "))
        expect(buttons).to_have_count(8)
        if i==0:
            buttons.nth(4).evaluate("el=>el.scrollIntoView({block:'center'})")
            page.wait_for_timeout(500)
            Path("tmp").mkdir(exist_ok=True)
            page.screenshot(path="tmp/comptes55.png")
        with page.expect_response(lambda r: r.url.endswith('/api/state') and r.status==200) as state:
            buttons.nth(i).click()
        data=state.value.json()
        assert data["user"]["casaDemo"]
        assert all(c["area"]=="06.141.01.0" for c in data["cases"])
        assert all(c["area"]=="06.141.01.0" for c in data["board"])
        if i==7:
            assert data["cases"]==[] and list(data["stats"])==["06"]
        print(data["user"]["role"],len(data["cases"]),flush=True)
        page.get_by_text("● En direct").last.wait_for()
        click("Compte")
        page.get_by_text("Casablanca · Serveur partagé",exact=True).last.wait_for()
        click("Se déconnecter")
    assert not errors,errors
    browser.close()
