"""Recette mobile Web. Démarrer l’API et installer Playwright avec Edge avant de lancer ce test."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge")
    page = browser.new_page(viewport={"width":390,"height":840},is_mobile=True,has_touch=True)
    failures=[]
    page.on("pageerror",lambda error: failures.append(str(error)))

    def click(label):
        page.get_by_text(label,exact=True).last.click()

    def note(value):
        page.locator("textarea").last.fill(value)

    page.goto("http://localhost:4200")
    click("Carte")
    click("Relief")
    frame=page.frame_locator("iframe").last
    frame.locator("#surface").wait_for()
    frame.locator("#plus").click()
    frame.locator("#reset").click()
    assert frame.locator("#surface").evaluate("c=>c.width>0 && c.height>0")
    page.get_by_label("Rechercher un territoire").last.fill("marrakech")
    click("Marrakech")
    click("Signaler un problème")
    click("Citoyen")
    page.get_by_label("Rue et repère à proximité").last.fill("Bab Doukkala")
    note("Éclairage public en panne")
    click("Envoyer la demande")
    click("Compte")
    click("Agent de coordination")
    click("Signalement de voirie")
    click("Prendre en charge")
    note("Vérifier la lampe")
    click("Confier à l’équipe régionale")
    click("Compte")
    click("Équipe 07 · Marrakech-Safi")
    click("Signalement de voirie")
    click("Démarrer l’intervention")
    note("Lampe changée")
    click("Transmettre le compte rendu")
    click("Compte")
    click("Agent de coordination")
    click("Signalement de voirie")
    note("Réparation confirmée")
    click("Valider")
    click("Compte")
    click("Citoyen")
    click("Signalement de voirie")
    page.get_by_text("Réparation confirmée",exact=True).last.wait_for()
    click("Carte")
    page.get_by_label("Rechercher un territoire").last.fill("اجنانات")
    page.get_by_text("اجنانات",exact=True).first.click()
    page.get_by_text("Le tracé représente",exact=False).last.wait_for()
    assert not failures, failures
    print("Parcours mobile validé")
    browser.close()
