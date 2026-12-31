# Sources et transformations de l’atlas

Répertoire et chiffres de population issus du Haut-Commissariat au Plan, RGPH 2024, mis en forme par [Morocco Communes](https://github.com/zkousama/morocco-communes/tree/main/data/v1), sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les fichiers places.json et villages.json regroupent les noms, codes, catégories et populations retenus. Les huit préfectures d’arrondissements ne sont pas comptées parmi les 75 provinces et préfectures. [Données des douars du HCP](https://www.hcp.ma/Population-et-menages-par-douars-selon-les-resultats-du-recensement-general-de-la-population-et-de-l-habitat-de-2024_a4208.html).

Le fichier shapes.json est une base dérivée des [limites OSM](https://github.com/zkousama/morocco-communes/tree/main/data/v1/geometry) © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), redistribuée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Les communes sont projetées sur un plan local simplifié, quantifiées et agrégées pour chaque niveau. Contour indisponible pour Sidi Mohamed Benmansour. Certaines limites présentent des lacunes, notamment près d’Azrou. Ne pas utiliser pour le bornage, les itinéraires ou les décisions administratives.

Le fichier heights.json est un rééchantillonnage de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) Mapzen, niveau 8, consulté le 30 décembre 2026. USGS, global GMTED2010 and SRTM terrain data. Global ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration. [Attributions Tilezen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Résolution approximative de 1,1 km pour la grille fine et 3,3 km pour la grille nationale. Les hauteurs sont exagérées pour le rendu.

Le fichier mosaic.json contient une image [NASA GIBS Blue Marble Shaded Relief Bathymetry](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities) de 2 160 × 2 016 pixels. Elle permet de situer les reliefs et ne montre pas la situation en temps réel. Le fichier anchors.json contient les points intérieurs dérivés des polygones OSM par polylabel sous ODbL. Le fichier access.json associe aux codes des douars les populations et les distances moyennes à une route revêtue, une école primaire et un centre de santé (HCP via Morocco Communes, CC BY 4.0). Les distances absentes sont conservées comme valeurs nulles.

La couche facultative en ligne utilise [OpenFreeMap](https://openfreemap.org/quick_start/), © OpenMapTiles, données © contributeurs OpenStreetMap. Les bâtiments suivent les hauteurs disponibles dans ces tuiles. Le rendu utilise les distributions JavaScript et CSS de MapLibre GL JS 5.12.0 regroupées dans maplibre.json, voir [licence](MapLibre-LICENSE.txt). La météo à la demande provient de [Open-Meteo](https://open-meteo.com/en/docs), sous CC BY 4.0.

Pour reconstruire ces fichiers depuis le dossier du projet, installer les dépendances npm et Python avec NumPy, Shapely 2 et Pillow, puis exécuter les commandes suivantes. Les sources amont peuvent évoluer.

```
python tools/atlas.py
node tools/shapes.cjs
python tools/terrain.py
python tools/context.py
```

## Étiquettes arabes du plan

Les vues Plan et Nuit chargent localement @mapbox/mapbox-gl-rtl-text 0.3.0. Le module ICU gère les formes contextuelles et le sens de lecture dans les libellés mixtes. Les noms sources restent dans leur ordre Unicode logique. Le fichier rtl.json contient le champ js issu de dist/mapbox-gl-rtl-text.js de cette version. Voir [les licences Mapbox et ICU](RTL-LICENSE.md).

## Fonds satellites annuels

Les millésimes 2018 et 2024 sont consultés en ligne pour la zone affichée. Les libellés et contours actuels sont superposés à la mosaïque. Les bâtiments vectoriels actuels sont masqués sur ces deux fonds. [Conditions et attributions des fonds non commerciaux](https://cloudless.eox.at/license-non-commercial) · [Licence CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

- EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2018)
- EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2024)
