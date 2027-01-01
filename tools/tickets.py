"""Recette mobile des motifs et du catalogue, avec une session locale isolée."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import json

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge",args=["--enable-unsafe-swiftshader"])
    page=browser.new_page(viewport={"width":390,"height":855},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(20000)
    def label(x):
        return page.get_by_text(x,exact=True).last
    def click(x):
        label(x).click()
    page.add_init_script("if(window===window.top) sessionStorage.setItem('session','local:citoyen::casa')")
    page.goto("http://localhost:4200")
    label("Bonjour, Salma").wait_for()
    click("Services")
    label("Tous les services").wait_for()
    services=json.loads(Path("services.json").read_text(encoding="utf8"))
    assert len(services)==9
    for service in services.values():
        label(service[2]).wait_for()
    for title in ["Candidature à un stage","Stationnement résidentiel","Rendez-vous au guichet","Bourse d’études"]:
        assert not label(title).count()
    click("Accueil")
    click("Signaler")
    page.get_by_label("Rechercher un territoire").last.fill("Marrakech")
    click("Marrakech")
    frame=page.frame_locator("iframe").last
    frame.locator("#msg").wait_for(state="hidden",timeout=45000)
    frame.locator("canvas").first.tap(position={"x":175,"y":148})
    label("Effacer le repère").wait_for()
    click("Continuer la démarche")
    label("Nouveau signalement").wait_for()
    page.wait_for_timeout(500)
    page.screenshot(path="tmp/topics54.png")
    click("Autre")
    page.get_by_label("Précisez le motif").last.fill("Banc détérioré")
    point=page.get_by_label("Lieu et repère").last.input_value()
    assert point.startswith('31.'),point
    page.get_by_label("Description").last.fill("Le banc à côté du jardin est cassé.")
    click("Garder un brouillon")
    label("Brouillon enregistré sur cet appareil.").wait_for()
    click("Envoyer la demande")
    label("Autre · Banc détérioré").wait_for()
    label(point).wait_for()
    click("Services")
    click("Acte de naissance")
    click("Copie intégrale")
    page.get_by_label("Commune de naissance").last.fill("Casablanca")
    page.get_by_label("Description").last.fill("Demande de copie fictive")
    click("Envoyer la demande")
    label("Copie intégrale").wait_for()
    assert not errors,errors
    print("9 services, emplacement, autre, brouillon, dépôt et acte validés")
    browser.close()
