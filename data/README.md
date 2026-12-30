# Sources et transformations de l’atlas

Répertoire et chiffres de population issus du Haut-Commissariat au Plan, RGPH 2024, mis en forme par [Morocco Communes](https://github.com/zkousama/morocco-communes/tree/main/data/v1), sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les fichiers places.json et villages.json regroupent les noms, codes, catégories et populations retenus. Les huit préfectures d’arrondissements ne sont pas comptées parmi les 75 provinces et préfectures. [Données des douars du HCP](https://www.hcp.ma/Population-et-menages-par-douars-selon-les-resultats-du-recensement-general-de-la-population-et-de-l-habitat-de-2024_a4208.html).

Le fichier shapes.json est une base dérivée des [limites OSM](https://github.com/zkousama/morocco-communes/tree/main/data/v1/geometry) © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), redistribuée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les communes sont projetées sur un plan local simplifié, quantifiées et agrégées pour chaque niveau. Contour indisponible pour Sidi Mohamed Benmansour. Certaines limites présentent des lacunes, notamment près d’Azrou. Ne pas utiliser pour le bornage, les itinéraires ou les décisions administratives.

Le fichier heights.json est un rééchantillonnage de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) Mapzen, niveau 6, consulté le 30 décembre 2026. USGS, global GMTED2010 and SRTM terrain data. Global ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration. [Attributions Tilezen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Résolution approximative de 4 km. Les hauteurs sont exagérées pour le rendu. La vue communale ne modélise pas les bâtiments.

Pour reconstruire ces fichiers depuis le dossier du projet, installer les dépendances npm et Python avec NumPy, Shapely 2 et Pillow, puis exécuter les commandes suivantes. Les sources amont peuvent évoluer.

```
python tools/atlas.py
node tools/shapes.cjs
python tools/terrain.py
```
