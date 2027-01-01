"""Vérifie le guide public et la sélection explicite en simulation."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge")
    page = browser.new_page(viewport={"width":390, "height":875}, has_touch=True, is_mobile=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def click(text):
        page.get_by_text(text,exact=True).last.click()
    def role(name):
        page.get_by_role("button",name=name,exact=True).click()
    page.goto("http://localhost:4200")
    click("Rôles et permissions")
    page.get_by_text("Qui peut faire quoi ?").wait_for()
    restricted = "Dossier individuel inaccessible à ce rôle."
    read = "Consultation possible. Aucun changement de statut à cette étape."
    staff = [
        "Prendre en charge",
        "Confier à l’équipe régionale  ·  Demander un complément  ·  Refuser",
        read, read, "Valider  ·  Confier à l’équipe régionale", read,
    ]
    expected = {
        "Citoyen": [read]*5 + ["Confirmer la résolution  ·  Rouvrir le dossier"],
        "Agent de coordination": staff,
        "Chef de service technique": staff,
        "Responsable communal": staff,
        "Responsable provincial": staff,
        "Responsable régional": staff,
        "Administration nationale": [restricted]*6,
        "Équipe de terrain": [
            restricted, restricted, "Démarrer l’intervention",
            "Transmettre le compte rendu", read, restricted,
        ],
    }
    for name, actions in expected.items():
        role(name)
        for action in actions:
            page.get_by_text(action,exact=True).last.wait_for()
            role("Cas suivant")
    assert not page.evaluate("sessionStorage.getItem('session')")
    page.get_by_text(restricted,exact=True).wait_for()
    role("Cas suivant")
    role("Cas suivant")
    page.get_by_text("Démarrer l’intervention",exact=True).wait_for()
    click("Essayer ce rôle à Casablanca")
    page.get_by_text("Mes interventions",exact=True).wait_for()
    click("Compte")
    click("Rôles et permissions")
    page.get_by_text("MON RÔLE",exact=True).wait_for()
    page.wait_for_timeout(450)
    page.screenshot(path="tmp/roles.png")
    click("Traiter WT–0003")
    page.get_by_text("Démarrer l’intervention",exact=True).last.wait_for()
    assert not errors, errors
    print("8 profils, changement explicite, cas et dossier autorisé validés")
    browser.close()
