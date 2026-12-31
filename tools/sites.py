from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel="msedge",args=["--enable-unsafe-swiftshader"])
 t=b.new_page(viewport={"width":390,"height":880},has_touch=True)
 t.set_default_timeout(35000)
 errors=[]
 t.on("pageerror",lambda e:errors.append(str(e)))
 def click(x):t.get_by_text(x,exact=True).last.click()
 def snap(n):
  Path("tmp").mkdir(exist_ok=True)
  t.wait_for_timeout(600)
  t.screenshot(path="tmp/v5"+n+".png")
 t.goto("http://localhost:4200")
 click("Comparer deux sites")
 click("Placer le site A")
 fr=t.frame_locator("iframe").last
 fr.locator("canvas").first.wait_for()
 fr.locator("#msg").wait_for(state="hidden")
 fr.locator("canvas").first.tap(position={"x":168,"y":151})
 click("Utiliser cet emplacement")
 t.get_by_text("Placer le site A").last.scroll_into_view_if_needed()
 snap("site")
 click("Placer le site B")
 click("Comparer")
 slider=fr.get_by_label("Comparer 2018 et 2024")
 slider.wait_for()
 slider.fill("63")
 assert slider.input_value()=="63"
 t.wait_for_timeout(5500)
 snap("split")
 click("Plan")
 click("Tableau communal")
 click("Transports")
 snap("ville")
 assert not errors,errors
 print("Emplacements, curseur et tableau communal validés")
