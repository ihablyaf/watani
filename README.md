# WATANI

Prototype étudiant indépendant de services publics fictifs. Ne saisir aucune donnée réelle.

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

## Démonstration

1. Choisir Ma ville avec le compte citoyen. Indiquer une rue fictive et décrire la panne. Enregistrer un brouillon ou envoyer le signalement.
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

Utiliser une version d’Expo Go compatible avec le SDK 58. La commande suivante vérifie la compilation du code Android. Elle ne produit pas d’APK.

```sh
npx expo export --platform android --output-dir .expo/android
```

## Organisation

- App.js définit la navigation et la session partagée.
- src/catalogue.js, src/account.js et src/dossiers.js contiennent les écrans.
- src/ui.js contient les composants graphiques. src/client.js gère les appels et les jetons.
- services.json décrit les huit formulaires. Les indices servent d’identifiants persistants. Conserver leur ordre.
- server/api.mjs gère les utilisateurs, les sessions, les créneaux, les dossiers et les événements.
- server/test.mjs vérifie l’API avec une base en mémoire.
- docs/Cahier-des-charges.pdf présente les exigences. Modifier le fichier HTML voisin et l’imprimer au format A4 avec les arrière-plans pour réviser le PDF.

## Limites

Le prototype reste local. Un seul rôle agent couvre tous les services. Les validations ne délivrent aucun acte officiel. Les brouillons sont locaux et les échanges nécessitent une connexion au serveur. Avant toute diffusion, retirer les comptes de démonstration et revoir les autorisations et l’hébergement. Les lots de la page 5 sont proposés à l’équipe, sous réserve d’accord pédagogique.

