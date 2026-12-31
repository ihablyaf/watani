"""Parcours connecté sur une base jetable. Lancer à la racine du dépôt avec Node 26."""
from playwright.sync_api import sync_playwright
import subprocess
from pathlib import Path
from time import sleep
server=subprocess.Popen(["node","--input-type=module","-e","import {createApi} from './server/api.mjs';createApi(':memory:').listen(4268,'127.0.0.1')"])
try:
 with sync_playwright() as p:
  b=p.chromium.launch(channel="msedge",args=['--enable-unsafe-swiftshader'])
  t=b.new_page(viewport={"width":390,"height":850},is_mobile=True,has_touch=True)
  t.set_default_timeout(50000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.route("http://127.0.0.1:4200/api/**",lambda route:route.continue_(url=route.request.url.replace(':4200/',':4268/')))
  t.route("http://127.0.0.1:4200/**",lambda route:route.continue_(url=route.request.url.replace(':4200/',':4268/')))
  def click(label):t.get_by_text(label,exact=True).last.click()
  def fill(label,v):t.get_by_label(label,exact=True).last.fill(v)
  def snap(name):
   Path("tmp").mkdir(exist_ok=True)
   t.wait_for_timeout(800)
   t.screenshot(path='tmp/v4'+name+'.png')
  sleep(4)
  t.goto("http://127.0.0.1:4200/")
  click('Connexion')
  fill('Adresse e-mail','salma@watani.test')
  fill('Mot de passe','Watani26!')
  click('Se connecter')
  click('Signaler')
  t.get_by_label('Rechercher un territoire').last.fill('Marrakech')
  click('Marrakech')
  click('Choisir cette commune' if t.get_by_text('Choisir cette commune').count() else 'Continuer la démarche')
  fill("Rue et repère à proximité","Marrakech")
  fill("Description","Lampadaire en panne")
  click("Prioritaire")
  with t.expect_file_chooser() as fc:click("Joindre une photo")
  fc.value.set_files("ville.png")
  t.get_by_text('Retirer la photo').last.wait_for()
  snap('photo')
  click("Envoyer la demande")
  t.get_by_text("Historique",exact=True).last.wait_for()
  snap('dossier')
  click('Compte')
  click('Mon portefeuille')
  click('Ouvrir le portefeuille')
  click('Afficher le QR du reçu')
  code=t.get_by_label("Code à copier").last.input_value()
  assert len(code)==48
  snap("qr")
  click('Compte')
  fill('Code lu par le téléphone',code)
  click("Vérifier le dépôt")
  t.get_by_text("WT–0001 · Déposé",exact=True).last.wait_for()
  assert not errors,errors
  print("Photo, reçu et vérification validés")
finally:
 server.terminate()
 server.wait()
