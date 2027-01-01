# WATANI • version mobile 0.5.5

Prototype étudiant indépendant de services publics fictifs. Ne saisir aucune donnée réelle.

## Rôles et permissions

Depuis l’accueil déconnecté ou depuis Compte, ouvrir **Rôles et permissions**. Sélectionner un profil et faire défiler les six cas de Casablanca. Ces exemples fixes permettent de comparer chaque rôle au même stade, même après avoir modifié les dossiers de la démo. Le guide utilise les fonctions de lecture et de transition de `workflow.js`. Le bouton pour essayer un rôle est réservé à l’entrée dans la simulation et aux sessions Casablanca. Il ne modifie pas les droits des comptes du serveur.

[Fiche des huit profils](docs/Roles-Watani.pdf) · [Capture au format téléphone](docs/web/roles.png). Pour contrôler les 48 combinaisons des profils et des exemples avec Edge et Playwright, lancer `python tools/roles.py` après démarrage de la version web sur le port 4200.

## Comptes de démonstration · Casablanca

[Fiche des huit accès pour la soutenance](docs/Comptes-Casablanca.pdf)

Choisir **Comptes connectés à Casablanca** puis toucher un profil sous le formulaire. Le serveur est nécessaire pour les données partagées. Les huit accès sont publics et réservés aux exercices avec des données fictives. Sur un téléphone sans accès au serveur, choisir **Démo Casablanca**. Le périmètre des comptes de démonstration est la commune de Casablanca, y compris pour les profils de la région 06. L’atlas reste national.

## Démo Casablanca à sept personnes

Depuis l’accueil déconnecté, choisir **Démo Casablanca**. Les cinq repères actifs ouvrent les dossiers. Le sixième, déjà validé, figure dans la liste. Dans **Compte**, changer de rôle ou choisir **Recommencer la démo** puis **Restaurer les six cas**. La simulation est distincte du serveur et de l’atelier ordinaire.

[Déroulé de 12 minutes](docs/Demo-Casablanca.pdf) · [Consignes et tests](docs/Conformite-Casablanca.md)

## Essayer la version 0.5

L’accueil change avec le rôle. Ouvrir des fenêtres ou profils de navigateur indépendants pour conserver les sessions séparées. Une fois la connexion établie, le libellé **En direct** apparaît sur l’accueil. Les trois interfaces utilisent le même projet React Native. Le bureau de coordination passe à deux colonnes sur grand écran.

| Profil de test | E-mail | Manipulation |
| --- | --- | --- |
| Citoyen | salma@watani.test | Signaler une panne à Casablanca, puis suivre la réponse |
| Agent | agent@watani.test | Prendre en charge, écrire une note interne et affecter à l’équipe |
| Technicien | terrain06@watani.test | Démarrer la mission puis transmettre un compte rendu |
| Chef technique | chef@watani.test | Contrôler une intervention |
| Responsable communal | commune@watani.test | Traiter une demande communale |
| Responsable provincial | province@watani.test | Examiner les dossiers de la préfecture |
| Responsable régional | region06@watani.test | Suivre les projets et les délais |
| National | national@watani.test | Consulter les indicateurs régionaux sans fiche nominative |

Mot de passe de démonstration commun `Watani26!`. Après le contrôle de l’agent, le citoyen peut confirmer ou rouvrir le dossier. Pour reproduire une coupure, interrompre le réseau du navigateur du technicien après ouverture du dossier et avant envoi du compte rendu. Le rétablir en laissant l’application ouverte. La reprise est tentée toutes les huit secondes lorsqu’un envoi est en attente, ainsi qu’à la reconnexion. Une action sur un historique périmé est conservée pour relecture. Une fois l’information reprise, la retirer de la file locale. Le stockage temporaire est en clair et réservé à des essais fictifs.

- **Carte → Activité** affiche les interventions actives visibles du compte, avec densité et repères. Toucher un groupe puis une référence. Le bleu désigne un point communal indicatif et l’orange une paire de coordonnées. Un texte libre ne donne pas de géolocalisation précise.
- **Carte → Comparer** donne une vue synchronisée de 2018 et 2024. Utiliser le curseur pour déplacer la séparation. Les deux vues demandent un téléphone compatible WebGL et une connexion.
- **Carte → commune → Tableau communal** regroupe sept secteurs et les publications. Dans Projets, suivre un chantier ne vaut pas un vote. L’onglet des notifications permet de filtrer les abonnements.
- **Comparer deux sites** ouvre une simulation spatiale de capacité à paramètres identiques. Placer les points A et B en choisissant une commune, puis une rue. Les populations sont comptées en entier à partir de points de référence. Les estimations ne mesurent pas l’accès réel.
- **Guide** accepte notamment « suivi de mes dossiers » ou « dossier 12 ». Il rend une synthèse des statuts autorisés. L’orientation utilise un classement local sans génération de texte libre.
- **Signaler** ouvre le choix du lieu, puis 17 motifs et « Autre ». Les neuf démarches demandent un motif. Une précision libre de 3 à 80 caractères est requise pour « Autre ». Les dossiers existants restent consultables. Les anciennes versions du client doivent être mises à jour avant tout nouveau dépôt.

## Composants optionnels

La base opérationnelle de l’application est SQLite. Le sous-projet indépendant `server/gis` contrôle le calcul des implantations dans un PostgreSQL embarqué expérimental avec PostGIS. Exécuter `npm ci` puis `npm test` dans ce répertoire. Il traite seulement les coordonnées et populations publiques en mémoire. Aucune migration automatique de comptes ou de dossiers.

Le fichier Compose permet de construire la version Web et l’API avec `docker compose up --build` depuis la racine si Docker est installé et le port 4200 disponible. Le service est publié sur la boucle locale uniquement. Le volume dédié démarre avec une base de test indépendante. Ce mode n’a pas été exécuté sur le poste de développement.

Les clients connectés utilisent `/api/live` pour recevoir un signal sur WebSocket. Le jeton est envoyé au premier message. Les données passent par la lecture authentifiée de `/api/state`. Les notes d’équipe passent par `POST /api/coordination/:id`. Relayer les connexions WebSocket et servir en HTTPS avant toute expérimentation hébergée. Les comptes et les droits de démonstration ne conviennent pas à une exposition publique.

## Parcours complémentaires

L’application utilise uniquement des données d’exercice. **Carte → Explorer** donne accès à la mesure de distance et à la recherche des rues et établissements visibles après zoom. **Satellite** affiche la mosaïque 2024. **2018** montre l’autre millésime. Les données de la zone consultée passent par EOX et OpenFreeMap. Les toponymes actuels restent visibles. Ne pas déduire l’année de construction d’un bâtiment de ces vues. Google Maps reçoit la destination sur demande d’itinéraire externe.

**Réglages** permet de tester le mode sombre, la taille du texte et les traductions partielles de la navigation. **Notifications** rassemble l’historique des dossiers visibles et les publications. Synchronisation pendant la session, sans notification système. Dans **Monde rural**, comparer le coût de deux scénarios par habitant des douars qui franchiraient le seuil.

Les huit comptes connectés partagent les dossiers de Casablanca selon leurs droits. Le profil national ne voit que des totaux. Dans le portefeuille, les QR de nouveaux dossiers connectés renvoient des codes à copier dans **Compte**. Un tiers connecté qui dispose du code peut lire la référence et l’état. Utiliser une base de test et des images sans personne identifiable.

[Présentation orale pour sept personnes](docs/Soutenance.md) · [Recette](docs/Recette-mobile.md) · [Répartition](docs/Plan-equipe.md)

## Nouveautés et parcours conseillés

**Atlas.** La barre horizontale permet de comparer le relief, le fond satellite, les limites, la population et les projets. Un compte connecté dispose aussi de la couche Dossiers. Le bouton à droite de la recherche agrandit la carte. Après avoir choisi la commune, ouvrir Limites puis toucher un emplacement pour préremplir le signalement. Plan et Nuit utilisent Internet. La carte s’ouvre sur Plan. Déplacer la carte et zoomer avec deux doigts pour passer du pays aux rues. Toucher une zone pour choisir un territoire ou, à partir du niveau de zoom 12, déposer un repère. Sans connexion, sélectionner Limites ou Relief. Dans Plan, toucher Vue 3D pour incliner la carte et voir les bâtiments disponibles. Les volumes ne sont pas des relevés architecturaux.

**Accès aux services.** Ouvrir Monde rural. Choisir la route, l’école ou le centre de santé. Modifier le seuil et la réduction de distance, puis sélectionner un douar pour ouvrir sa fiche. Les résultats reposent sur des moyennes de recensement et une hypothèse de réduction uniforme. Les données manquantes ne sont pas des distances nulles.

**Projets publics.** Depuis la fiche d’une commune, l’agent ou le responsable régional publie un projet, précise le budget et met à jour les dépenses et l’avancement. Les citoyens peuvent apporter ou retirer leur soutien. La rubrique Avis permet de simuler une annonce locale et les inscriptions bénévoles. Les douze projets initiaux sont inventés. Sans session, seul le jeu d’exemples est affiché. Après connexion, actualiser pour voir les modifications des autres participants.

**Guide et portefeuille.** Le guide classe neuf démarches par similarité de mots et groupes de caractères en français, en arabe et en anglais avec quelques expressions en darija. Lecture française ou arabe selon les voix disponibles. Le portefeuille contient des reçus de dépôt sans valeur administrative et des dates de rappel locales. Le déverrouillage système est demandé sur mobile connecté. Le mode exercice et la version Web sont accessibles sans biométrie.

**Données transmises.** La localisation est facultative et limitée à la demande de l’utilisateur. Le calcul du territoire se fait sur l’appareil. Supprimer le repère avant le dépôt si les coordonnées ne doivent pas être enregistrées. Les tuiles de rues et de nuit passent par OpenFreeMap et révèlent la zone consultée au fournisseur. Le cœur de l’atlas et la simulation locale restent utilisables hors connexion.

## Démonstration sur un seul téléphone

Ouvrir **Carte**. Toucher une région, une province puis une commune, ou rechercher un nom en français ou en arabe. Les douars se recherchent en arabe. La position précise du douar n’est pas disponible. Le relief représente le terrain à l’échelle nationale et devient approximatif au niveau local. Voir [les sources géographiques](data/README.md).

1. Rechercher Casablanca et choisir la commune. Toucher **Signaler un problème** puis **Citoyen** dans la simulation hors ligne.
2. Décrire une panne et envoyer le signalement. Le bandeau de simulation en haut ouvre le sélecteur de rôles.
3. Passer à **Agent de coordination**, ouvrir le dossier, le prendre en charge et transmettre une consigne.
4. Passer à **Équipe 06 · Casablanca-Settat**, démarrer l’intervention et transmettre un compte rendu.
5. Repasser au rôle agent et valider le travail ou le renvoyer à l’équipe. En mode citoyen, lire le résultat dans Suivi.

La simulation n’accède à aucun service distant. Son stockage en clair est réservé aux données fictives. Le changement de rôle est libre uniquement dans cette simulation. La déconnexion permet de revenir aux comptes du serveur.

## Lancement local

Utiliser Node.js 26 et npm depuis ce dossier.

```sh
npm ci
npm test
npm run build
npm run api
```

Ouvrir http://localhost:4200 dans deux profils de navigateur. La commande de compilation produit la version Web dans dist. Relancer cette commande après modification de l’interface. Le serveur crée watani.sqlite au premier démarrage. Le fichier reste hors de Git.

Les comptes de démonstration figurent dans le tableau en tête de ce document. Les anciens profils régionaux hors Casablanca ne permettent plus la connexion. Les dossiers antérieurs restent en base. Les six exemples connectés sont créés une seule fois, indépendamment des six exemples locaux.

## Démonstration

1. Choisir Logement avec le compte citoyen. Indiquer une adresse fictive et décrire la demande. Enregistrer un brouillon ou envoyer la demande.
2. Ouvrir le dossier côté agent depuis Demandes. Cliquer sur Prendre en charge puis préciser le renseignement manquant et demander un complément.
3. Côté citoyen, actualiser le détail et envoyer le complément.
4. Côté agent, actualiser, reprendre le dossier et renseigner le motif de validation. Le citoyen peut lire la réponse après actualisation.
5. Essayer « Autre », préciser le motif et vérifier sa présence dans le suivi. Les comptes de test partagent la même base.

## Expo sur Android

Avec un émulateur Android et adb, démarrer le serveur local puis utiliser un deuxième terminal PowerShell.

```powershell
adb reverse tcp:4200 tcp:4200
$env:EXPO_PUBLIC_API_URL='http://127.0.0.1:4200'
npm start -- --android
```

Sur l’APK, le mode connecté utilise le serveur local via le transfert USB ci-dessus. Un téléphone physique nécessite le débogage USB autorisé pour ce seul mode. Le mode simulation n’a besoin ni de serveur ni de câble. Pour le développement, utiliser une version d’Expo Go compatible avec le SDK 58. La commande suivante vérifie la compilation du code Android. Elle ne produit pas d’APK.

```sh
npx expo export --platform android --output-dir .expo/android
```

Pour compiler un APK de démonstration sur Windows avec Android Studio et les variables JAVA_HOME et ANDROID_HOME configurées, utiliser un chemin court sans espace (par exemple dans le profil utilisateur, dossier wtn). Après npm ci, exécuter les commandes suivantes.

```powershell
npx expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64" --max-workers=3
```

Le fichier produit se trouve dans android/app/build/outputs/apk/release. La signature de développement doit être remplacée avant une distribution publique.

## Organisation

- App.js définit la navigation et la session partagée.
- src/catalogue.js, src/account.js et src/dossiers.js contiennent les écrans.
- src/ui.js contient les composants graphiques. src/client.js gère les appels et les jetons.
- src/atlas.js gère la sélection des territoires. src/mapDocument.js dessine un maillage WebGL en relief ou une carte plane sur les appareils sans WebGL.
- workflow.js regroupe les transitions et contrôles communs. src/local.js et src/workshop.js isolent la simulation sur appareil.
- services.json décrit les neuf services actifs. Leurs clés numériques sont persistantes. src/services.js conserve les libellés des anciennes références et workflow.js valide les motifs.
- civic.js définit les règles de publication, de participation et de budget partagées entre la simulation et l’API.
- src/territory.js regroupe la participation citoyenne, le pilotage et la simulation rurale. src/guide.js et src/intent.js proposent les démarches. src/evidence.js gère les photos et le contrôle du reçu. src/hub.js contient les réglages et les notifications.
- server/api.mjs gère les utilisateurs, les sessions, les dossiers et les événements.
- server/test.mjs vérifie l’API avec une base en mémoire.
- docs/Cahier-des-charges.pdf présente les exigences. Modifier le fichier HTML voisin et l’imprimer au format A4 avec les arrière-plans pour réviser le PDF.

## Limites

Le prototype reste local. Le rôle agent de coordination couvre encore tous les services. Les validations ne délivrent aucun acte officiel. Les brouillons sont locaux et les échanges entre appareils nécessitent un serveur partagé. Avant toute diffusion, retirer les comptes de démonstration et revoir les autorisations et l’hébergement. Les lots de la page 5 sont proposés à l’équipe, sous réserve d’accord pédagogique.
