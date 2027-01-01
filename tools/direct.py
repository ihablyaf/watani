"""Connected screens in independent sessions on a disposable local server."""
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from time import sleep
server=subprocess.Popen(["node","--input-type=module","-e","import {createApi} from './server/api.mjs';createApi(':memory:').listen(4269,'127.0.0.1')"])
base="http://127.0.0.1:4269"
try:
 with sync_playwright() as p:
  br=p.chromium.launch(channel="msedge",args=["--enable-unsafe-swiftshader"])
  issues=[]
  def shot(t,n):
   Path("tmp").mkdir(exist_ok=True)
   t.wait_for_timeout(750)
   t.screenshot(path="tmp/direct-"+n+".png")
  def click(t,x):t.get_by_text(x,exact=True).last.click()
  def login(email,width):
   t=br.new_page(viewport={"width":width,"height":880},has_touch=True)
   t.set_default_timeout(25000)
   t.on('pageerror',lambda e:issues.append(str(e)))
   t.goto(base)
   click(t,'Connexion')
   t.get_by_label("Adresse e-mail").fill(email+"@watani.test")
   t.get_by_label("Mot de passe").fill("Watani26!")
   click(t,"Se connecter")
   t.get_by_text("● En direct").last.wait_for()
   return t
  sleep(4)
  agent=login("agent",1410)
  tech=login("terrain07",390)
  salma=login("salma",390)
  click(salma,"Signaler")
  salma.get_by_label('Rechercher un territoire').last.fill('Marrakech')
  click(salma,'Marrakech')
  click(salma,'Continuer la démarche')
  click(salma,"Nid-de-poule")
  salma.get_by_label("Rue et repère à proximité").fill("31.63040, -7.99190")
  salma.locator("textarea").last.fill("Trou dans la chaussée")
  click(salma,"Envoyer la demande")
  salma.get_by_text("Historique",exact=True).wait_for()
  agent.get_by_text("Signalement de voirie",exact=True).last.wait_for(timeout=14500)
  shot(agent,"bureau")
  click(agent,"Signalement de voirie")
  click(agent,"Prendre en charge")
  agent.get_by_label("Note aux équipes").fill("Préparer la visite")
  click(agent,"Envoyer en interne")
  agent.get_by_text("Préparer la visite",exact=True).last.wait_for()
  agent.get_by_label("Motif ou consigne").fill("Inspecter la chaussée")
  click(agent,"Confier à l’équipe régionale")
  tech.get_by_text("Signalement de voirie",exact=True).last.wait_for(timeout=15000)
  shot(tech,"terrain")
  click(tech,"Signalement de voirie")
  click(tech,"Démarrer l’intervention")
  tech.get_by_label("Compte rendu").fill("Chaussée réparée")
  tech.wait_for_timeout(2300)
  tech.context.set_offline(True)
  click(tech,"Transmettre le compte rendu")
  tech.get_by_text("En attente du réseau",exact=False).last.wait_for()
  tech.get_by_text("● Envoi en attente",exact=True).last.wait_for()
  shot(tech,"attente")
  tech.context.set_offline(False)
  # Leave the existing session open to verify automatic retry.
  agent.get_by_text("Chaussée réparée",exact=True).last.wait_for(timeout=20000)
  agent.get_by_label("Motif ou consigne").fill("Contrôle terminé")
  click(agent,"Valider")
  salma.get_by_text("Confirmer la résolution",exact=True).wait_for(timeout=15000)
  assert not salma.get_by_text("Préparer la visite").count()
  click(salma,"Confirmer la résolution")
  salma.get_by_text("Résolution confirmée").last.wait_for()
  national=login("national",1350)
  shot(national,"national")
  assert not issues,issues
  print("Réception en direct, notes internes, synchronisation après déconnexion et résolution validées.")
finally:
 server.terminate()
 server.wait()
