# WATANI 0.5.5 • Rapport de tests

La vérification porte sur le prototype local et utilise uniquement des données fictives. Les tests REST créent une base SQLite en mémoire, indépendante des dossiers de démonstration.

## Comptes de Casablanca · version 0.5.5

Le test `python tools/comptes.py` ouvre les huit profils dans Edge, avec déconnexion entre les sessions. Sur le jeu initial, le citoyen, l’agent, les trois responsables et le chef technique reçoivent chacun six dossiers. Le technicien accède à trois missions et le profil national ne reçoit que les statistiques. Les tests de transmission en direct, de changement de rôle local et de création de ticket sont passés.

## Parcours web de la version 0.5.4

Sur Edge au format téléphone, le test `tools/tickets.py` vérifie les neuf services, la sélection du repère, la saisie d’un motif libre, la sauvegarde du brouillon et la présence du motif dans le dossier. Une demande de copie intégrale a également été déposée. Les contrôles `tools/direct.py`, `tools/sites.py` et `tools/casablanca.py` ont réussi. La vérification sur téléphone physique reste à faire.

## Tests automatisés de l’API et des données

Les dix-sept tests sont passés avec la commande `npm test` depuis la racine du projet.

| Essai | Résultat observé |
| --- | --- |
| Périmètres, confirmation et reprise | Les comptes pilotes refusent un dossier d’une autre région. Une demande technique rouverte a été validée puis confirmée. Le compte national reçoit des totaux sans dossier. |
| Extension du catalogue et des projets | Les neuf services actifs sont conservés. Une date de livraison impossible est rejetée. |
| Identité | La lecture sans session et le mot de passe erroné ont été refusés. |
| Dossiers | Un autre citoyen ne voit pas le dossier. Une réponse à la demande de complément conserve la référence. La clôture bloque les transitions suivantes. |
| Retrait du catalogue | Les douze anciens types de demande ont tous été refusés par le serveur. |
| Motif | Le dépôt sans motif est refusé. Le choix « Autre » avec précision est affiché dans le dossier. |
| Validation | Un type de service inconnu a été rejeté. Après déconnexion, la session a cessé de fonctionner. |
| Atlas | Le répertoire contient 12 régions, 75 provinces et préfectures, 1 503 communes et 33 189 douars. Le contrôle signale un unique contour communal absent, celui de Sidi Mohamed Benmansour. |
| Affectation | Le technicien 06 démarre une intervention à Casablanca mais ne peut pas la valider lui-même. |
| Coordonnées | La recherche locale retrouve la commune de chacun des 1 502 points d’ancrage, reconnaît un point de Marrakech et rejette un point extérieur. Ce contrôle vérifie la cohérence interne des données et ne certifie pas les frontières. |
| Projets | La publication hors région, le dépassement budgétaire, le recul de progression et la participation après clôture ont été refusés. La réponse de l’API masque les identifiants des soutiens. |
| Responsable régional | Les dossiers extérieurs à Casablanca sont exclus, y compris les autres communes de la région 06. |

## Navigation tactile dans le navigateur

Essais réalisés sous Edge en vue mobile 390 × 840. Lancer l’application sur le port 4200, installer le paquet Python Playwright et exécuter `python tools/parcours.py` avec Edge installé.

- Le passage du Maroc à Marrakech-Safi, à la préfecture puis à la commune fonctionne. Les commandes de zoom, le recentrage et le changement de vue 2D/3D ont été essayés.
- La recherche en arabe du douar اجنانات affiche le rattachement à Bni Boufrah et précise que le tracé correspond à la commune.
- En simulation hors ligne, le même dossier a été suivi du dépôt au contrôle final par changement de rôle. Le compte rendu et la décision apparaissent dans le suivi du citoyen.

## Vérifications complémentaires prévues

Comparer la lisibilité sur un téléphone physique d’entrée de gamme et sur iPhone. Tester les variations de taille de texte, le redémarrage du téléphone avec un brouillon, les coupures réseau au moment de l’envoi et la consommation de mémoire sur une longue session. Faire relire les attributions territoriales avant tout usage institutionnel.

## Application Web 0.3 en vue mobile

Le test du parcours précédent a été rejoué. Les couches de rues et de nuit ont chargé à Marrakech, avec inclinaison de la vue et volumes visibles. Un point choisi en mode Limites est repris dans le champ de localisation. En simulation locale, un soutien à un projet, une recherche en arabe, une simulation de distance d’accès et la création d’une échéance de portefeuille ont été vérifiés.

## APK 0.2 sur émulateur Android

Installation et lancement vérifiés sur un émulateur Android API 37, x86_64, écran de 1 080 × 2 400 pixels. Depuis la carte en relief, trois appuis successifs ouvrent Marrakech-Safi, la préfecture puis la commune de Marrakech. Le passage au compte citoyen hors ligne a conservé ce territoire dans le formulaire. La saisie au clavier du repère Bab Doukkala et du problème « Lampadaire en panne » a créé le dossier WT–0001 avec le statut Déposé. Les captures de cette session se trouvent dans le dossier android voisin. La suite du traitement par trois rôles a été vérifiée en vue mobile Web.

## APK 0.3 sur émulateur Android

Installation, démarrage, accès citoyen en simulation locale, carte en relief des douze régions et recherche de Marrakech vérifiés sur Android API 37, x86_64. La sélection de la commune donne accès aux vues Rues et Nuit. Les deux ont chargé les bâtiments en 3D avec une connexion Internet. Le démarrage à froid de la carte a pris plusieurs secondes et le contraste des rues en vue de nuit reste à améliorer. Captures dans [android/v03](android/v03).

La géolocalisation réelle, le déverrouillage système et les performances sur appareil physique restent à vérifier. Aucun test iOS effectué.

## Carte 0.3.1 en vue mobile Web

Le test en ligne `python tools/carte.py` vérifie le chargement du plan national, le choix d’une région par toucher, la recherche de Marrakech et la pose d’un repère sur le plan de rues. Le parcours hors ligne reste disponible via Relief et Limites. Le fond de plan provient d’OpenFreeMap. La couche Satellite reste une mosaïque nationale de faible résolution.

## Plan 0.3.2 en vue mobile Web

Vérification visuelle du sens de lecture et des lettres liées sur le plan national, à [Marrakech](web/marrakech-rtl.png) et dans les noms de rues à [Rabat](web/rabat-rtl.png). Contrôle de la couche Nuit à l’échelle nationale. Le test tools/carte.py contrôle aussi le chargement du module de rendu bidirectionnel dans la carte embarquée.

## Version 0.4 en vue mobile Web

- `python tools/recus.py` démarre un serveur éphémère avec une base en mémoire. Le citoyen connecté dépose un signalement prioritaire avec l’illustration de test, affiche le QR puis vérifie le code copié depuis le portefeuille. Aucun scan physique testé.
- `python tools/carte.py` vérifie les étiquettes arabes, le passage vers une région et la pose d’un repère. `python tools/parcours.py` vérifie le suivi partagé en simulation.
- Le contrôle visuel dans Edge à 390 × 850 a porté sur l’accueil clair et sombre, la mesure à vol d’oiseau, les mosaïques de 2018 et 2024 à Marrakech et l’accès au comparateur rural. Les captures se trouvent dans le dossier web/v04.
- Les projections nationales sont indicatives. La navigation multilingue est partielle. Le routage externe, les voix, la caméra et la localisation restent à évaluer sur téléphone réel. Tester séparément les petites tailles d’écran, la reprise réseau et la mémoire avec de nombreuses photos.

## APK 0.4.0 sur émulateur Android

Mise à jour réussie sur Android API 37, x86_64, en conservant le profil citoyen et un dossier de la simulation locale. Au démarrage à froid, l’interface système de l’émulateur a demandé de patienter. Après reprise, vérification de l’accueil, de la suggestion « تسرب الماء » vers le service Eau, des noms en arabe sur le plan national et de la vue Satellite 2024. Le premier affichage complet des tuiles a pris plusieurs secondes. [Captures Android](android/v04).

La photo et le contrôle d’un reçu ont été testés sur le Web. Il reste à les vérifier sur Android avec un téléphone physique, ainsi que la biométrie et le GPS. Aucun essai iOS.

## Version 0.5 · validation à plusieurs comptes

Les quatre contrôles supplémentaires de la suite automatisée couvrent la reprise et les droits des notes internes, le signal WebSocket, la distance et la capacité, puis les abonnements indépendants des votes.

| Essai | Résultat |
| --- | --- |
| `python tools/direct.py` | Sessions citoyen, coordination, technicien et administration nationale dans quatre contextes isolés. Le dépôt et l’affectation sont apparus sans intervention manuelle. Le navigateur du technicien a perdu son réseau, enregistré son compte rendu et repris l’envoi automatiquement. Le citoyen a confirmé la résolution sans voir la note interne. |
| `python tools/sites.py` | Placement sur la carte, retour au comparateur, déplacement du curseur des deux années et accès aux transports du tableau communal. |
| `python tools/carte.py`, `python tools/parcours.py`, `python tools/recus.py` | Les contrôles de carte, suivi local, photo et vérification d’un dépôt sont passés à nouveau. |
| `cd server/gis` puis `npm ci` et `npm test` | Le calcul PostGIS en mémoire retrouve les mêmes codes communaux que l’algorithme mobile pour les deux points par défaut, à 15 km. |

Les captures de ces essais sont dans [web/v05](web/v05). Le contrôle des coupures concerne une application déjà ouverte. Les files de synchronisation, l’autonomie, les photos et la charge mémoire restent à éprouver sur plusieurs appareils réels. Le lancement Docker n’a pas été testé sur cette machine.

## Contrôles finaux de la version 0.5

Le test `python tools/activity.py` dépose une demande géolocalisée fictive à Casablanca, ouvre la couche Activité et retrouve le dossier du Maârif en sélectionnant le premier marqueur. Le test à quatre comptes vérifie aussi que l’en-tête affiche « Envoi en attente » pendant la coupure.

L’APK 0.5.0 a été installé sur l’émulateur Android API 37. Pendant le démarrage à froid de l’émulateur, le lanceur et l’interface système ont temporairement demandé de patienter. Le comparateur de sites a affiché le résultat attendu pour Marrakech. La dernière compilation, après correction du libellé de synchronisation, a été réinstallée et lancée. Le passage du citoyen vers l’agent de coordination a conservé la même demande de voirie en simulation locale. Retour au profil citoyen vérifié. [Captures Android](android/v05). La coupure réseau à quatre comptes a été vérifiée sur le Web, pas sur Android.
