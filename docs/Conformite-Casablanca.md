# WATANI 0.5.2 — Vérification des consignes et rapport de test

Référence consultée pour cette version — *Consignes du projet (1).pdf*. Son empreinte SHA-256 est identique à celle de *Consignes du projet.pdf*. Cette vérification ne permet pas de dater une éventuelle consultation antérieure.

## Préparation du rendu à sept

| Exigence | État observé | À présenter ou à compléter |
|---|---|---|
| Groupe de 4 à 5 et responsable désigné | Organisation proposée à 7 dans [Plan-équipe](Plan-equipe.md) | Faire valider l’effectif si nécessaire et indiquer le responsable choisi |
| React Native, JavaScript, navigation, composants fonctionnels, gestion d’état | App.js, src/session.js et écrans dans src | Chaque membre explique ses propres modifications |
| API REST, authentification, stockage local | src/client.js, src/account.js, src/local.js et server/api.mjs | Montrer aussi une connexion au serveur de test. La démo de Casablanca utilise le simulateur local |
| Au moins 5 écrans, navigation, ergonomie, données et erreurs | Accueil, Carte, Services, Suivi, Dossier, Compte et autres écrans | Tester aussi la saisie invalide sur téléphone |
| Git et GitHub, suivi, contributions régulières | Historique Git local présent. Aucun dépôt distant configuré dans cette copie lors de la revue | Fournir le lien du dépôt, les tickets et les commits personnels réels |
| Participation et réunions | Plan de travail disponible | Joindre les comptes rendus datés et une fiche des tâches réalisées par chaque membre avec liens vers ses contributions |
| Documentation et cahier des charges | README, docs/Cahier-des-charges.pdf, docs/Recette-mobile.md, data/README.md | Vérifier les versions du rendu final et documenter les changements de chacun |
| Tests et présentation en français | Résultats ci-dessous, docs/Soutenance.pdf et [déroulé Casablanca](Demo-Casablanca.pdf) | Répéter le déroulé de 12 minutes dans la fenêtre de 10 à 15 minutes |

La fiche d’attribution doit refléter le travail effectué. Pour chaque personne, relever le nom, le lot, la tâche terminée, le lien vers le commit, le test réalisé et la date. Chaque participant doit comprendre le code qu’il présente.

## Rapport de test ciblé

Environnement de la recette web — Edge avec écran tactile simulé de 390 × 875, serveur local sur le port 4200. Les incidents sont inventés. Les quartiers servent de cadre narratif. Seule l’appartenance à la commune a été contrôlée avec les polygones du projet.

| Contrôle | Résultat |
|---|---|
| Suite existante avec npm test | 15 tests réussis |
| Vérification des six coordonnées avec communeAt | Six points dans la commune 06.141.01.0 |
| Vérification des historiques avec nextSteps et des droits avec canRead | Transitions autorisées, aucun accès individuel pour la région 07 ni pour le rôle national |
| Indicateurs de départ | Région 06, six dossiers dont un hors délai et un résolu |
| Démo dans tools/casablanca.py | Cinq repères actifs pour la région, trois pour le technicien |
| Prise en charge du dossier 1 et démarrage du dossier 3 | Les changements de statut persistent après changement de rôle |
| Confirmation du dossier 6 par le citoyen | État Confirmé enregistré |
| Restauration des six cas | États initiaux retrouvés, stockage de l’atelier ordinaire non créé |

Pour rejouer le test, lancer le serveur de la version web compilée puis exécuter `python tools/casablanca.py` avec Playwright et Edge. Un profil temporaire isole les données. Ce test ne couvre ni un téléphone physique ni une connexion simultanée de plusieurs appareils. La simulation de Casablanca reste sur un seul appareil. Seul le fond de carte réclame une connexion pour ce parcours.
