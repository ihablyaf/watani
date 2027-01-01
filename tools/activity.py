"""Exercice cartographique isolé, avec les six dossiers de Casablanca et un nouveau dépôt."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from time import sleep
import subprocess
server=subprocess.Popen(["node","--input-type=module","-e","import {createApi} from './server/api.mjs';createApi(':memory:').listen(4271,'127.0.0.1')"])
try:
 with sync_playwright() as p:
  b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
  t=b.new_page(viewport={"width":390,"height":880},is_mobile=True,has_touch=True)
  t.set_default_timeout(60000)
  errors=[]
  t.on("pageerror",lambda e:errors.append(str(e)))
  sleep(6)
  def click(x):t.get_by_text(x,exact=True).last.click()
  t.goto("http://127.0.0.1:4271")
  click("Connexion")
  t.get_by_label("Adresse e-mail").fill("salma@watani.test")
  t.get_by_label("Mot de passe").fill("Watani26!")
  click("Se connecter")
  t.get_by_text("● En direct").last.wait_for()
  click("Signaler")
  click("Continuer la démarche")
  click("Nid-de-poule")
  t.get_by_label("Rue et repère à proximité").last.fill("33.5865, -7.6184")
  t.locator("textarea").last.fill("Panne fictive")
  click("Envoyer la demande")
  t.get_by_text("Historique",exact=True).last.wait_for()
  click("Carte")
  click("Activité")
  fr=t.frame_locator("iframe").last
  fr.locator("canvas").first.wait_for()
  fr.locator("#msg").wait_for(state="hidden")
  t.wait_for_timeout(3500)
  Path("tmp").mkdir(exist_ok=True)
  t.screenshot(path="tmp/activite.png")
  fr.get_by_label("Ouvrir le dossier 1").tap()
  t.get_by_text("Signalement reçu à Maârif",exact=True).last.wait_for()
  assert not errors,errors
  print("Intervention activée depuis le plan")
finally:
 server.terminate()
 server.wait()
