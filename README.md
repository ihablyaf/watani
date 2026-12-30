# WATANI • version mobile 0.2

Prototype étudiant indépendant de services publics fictifs. Ne saisir aucune donnée réelle.

## Démonstration sur un seul téléphone

Ouvrir **Carte**. Toucher une région, une province puis une commune, ou rechercher un nom en français ou en arabe. Les douars se recherchent en arabe. La position précise du douar n’est pas disponible. Le relief représente le terrain à l’échelle nationale et devient approximatif au niveau local. Voir [les sources géographiques](data/README.md).

1. Rechercher Marrakech et choisir la commune. Toucher **Signaler un problème** puis **Citoyen** dans la simulation hors ligne.
2. Décrire une panne et envoyer le signalement. Le bandeau de simulation en haut ouvre le sélecteur de rôles.
3. Passer à **Agent de coordination**, ouvrir le dossier, le prendre en charge et transmettre une consigne.
4. Passer à **Équipe 07 · Marrakech-Safi**, démarrer l’intervention et transmettre un compte rendu.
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

| Rôle | Adresse | Mot de passe de démonstration |
| --- | --- | --- |
| Citoyen | salma@watani.test | Watani26! |
| Agent | agent@watani.test | Watani26! |
| Technicien Marrakech-Safi | terrain07@watani.test | Watani26! |

Les comptes terrain01 à terrain12 suivent la numérotation des régions. Chaque équipe ne reçoit que les interventions de voirie qui lui sont affectées. La vérification des accès se fait sur le serveur.

## Démonstration

1. Choisir Logement avec le compte citoyen. Indiquer une adresse fictive et décrire la demande. Enregistrer un brouillon ou envoyer la demande.
2. Ouvrir le dossier côté agent depuis Demandes. Cliquer sur Prendre en charge puis préciser le renseignement manquant et demander un complément.
3. Côté citoyen, actualiser le détail et envoyer le complément.
4. Côté agent, actualiser, reprendre le dossier et renseigner le motif de validation. Le citoyen peut lire la réponse après actualisation.
5. Essayer Rendez-vous pour vérifier la gestion des horaires. Les comptes de test partagent la même base.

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
- services.json décrit les huit formulaires. Les indices servent d’identifiants persistants. Conserver leur ordre.
- server/api.mjs gère les utilisateurs, les sessions, les créneaux, les dossiers et les événements.
- server/test.mjs vérifie l’API avec une base en mémoire.
- docs/Cahier-des-charges.pdf présente les exigences. Modifier le fichier HTML voisin et l’imprimer au format A4 avec les arrière-plans pour réviser le PDF.

## Limites

Le prototype reste local. Le rôle agent de coordination couvre encore tous les services. Les validations ne délivrent aucun acte officiel. Les brouillons sont locaux et les échanges entre appareils nécessitent un serveur partagé. Avant toute diffusion, retirer les comptes de démonstration et revoir les autorisations et l’hébergement. Les lots de la page 5 sont proposés à l’équipe, sous réserve d’accord pédagogique.

