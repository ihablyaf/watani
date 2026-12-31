"""Recette de la démo dans un profil Edge temporaire."""
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":390, "height":875}, has_touch=True, is_mobile=True)
    page.set_default_timeout(45000)
    page.goto("http://localhost:4200")
    def label(text):
        return page.get_by_text(text, exact=True).last
    def click(text):
        label(text).click()
    def records():
        return page.evaluate('JSON.parse(localStorage.getItem("watani-casa-v1"))')
    click("Démo Casablanca")
    frame = page.frame_locator("iframe").last
    expect(frame.locator('[aria-label^="Ouvrir le dossier"]')).to_have_count(5,timeout=60000)
    assert len(records()) == 6
    frame.get_by_label("Ouvrir le dossier 1").tap()
    click("Prendre en charge")
    label("Confier à l’équipe régionale").wait_for()
    assert records()[0]["status"] == "En cours"
    click("Compte")
    click("Équipe 06 · Casablanca-Settat")
    label("Mes interventions").wait_for()
    click("Compte")
    click("Carte de Casablanca")
    expect(frame.locator('[aria-label^="Ouvrir le dossier"]')).to_have_count(3,timeout=60000)
    frame.get_by_label("Ouvrir le dossier 3").tap()
    click("Démarrer l’intervention")
    label("Transmettre le compte rendu").wait_for()
    assert records()[2]["status"] == "Intervention"
    click("Compte")
    click("Citoyen")
    click("Compte")
    click("Carte de Casablanca")
    page.get_by_text("Roches Noires",exact=False).last.click()
    click("Confirmer la résolution")
    page.wait_for_function('JSON.parse(localStorage.getItem("watani-casa-v1"))[5].status === "Confirmé"')
    click("Compte")
    click("Recommencer la démo")
    click("Restaurer les six cas")
    page.wait_for_function('JSON.parse(localStorage.getItem("watani-casa-v1"))[0].status === "Déposé"')
    assert records()[2]["status"] == "Affecté" and records()[5]["status"] == "Validé"
    assert not page.evaluate('localStorage.getItem("watani-workshop-v1")')
    print("Casablanca OK")
    browser.close()
