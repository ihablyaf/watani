# WATANI • lots de développement et validation

Ce plan est une proposition pour sept personnes à faire valider par l’enseignant. Les fonctions déjà présentes forment une base de travail commune. Chacun doit pouvoir expliquer son code et documenter ses propres changements.

| Lot | Base à étudier | Prochaine livraison | Comment la vérifier |
| --- | --- | --- | --- |
| 1 · Identité | session, connexion, portefeuille, QR et impression | Échéances avec notifications locales facultatives, export et suppression | Activer puis révoquer les rappels et vérifier qu’aucune donnée n’apparaît sur le compte suivant |
| 2 · Carte | géométrie, terrain, polygones, rues et GPS | Contrôler les limites avec une source de référence et mesurer la précision sur le terrain | Comparer des positions de part et d’autre de chaque limite du territoire pilote |
| 3 · Démarches | 21 formulaires, créneaux et journal | Reprise des photos hors ligne, dépôt idempotent et annulation de créneau | Simuler une reprise réseau sans doublon et une modification simultanée |
| 4 · Interventions | agents, responsables et équipes régionales | Routage par équipe communale et relance en arrière-plan | Vérifier le refus hors périmètre, l’escalade, la reprise et la clôture |
| 5 · Monde rural | distances moyennes et comparaison des investissements | Calculer des trajets sur un réseau routier vérifié | Comparer l’estimation aux temps observés avec une commune partenaire |
| 6 · Langues et participation | guide local, synthèse vocale, avis et soutien | Interface arabe de droite à gauche, amazighe, puis recherche conversationnelle évaluée | Mesurer les erreurs sur une liste de requêtes anonymes validée par des locuteurs |
| 7 · Pilotage | budgets fictifs, compteurs et suivi de délai | Export des indicateurs agrégés, journal d’audit et export des données non nominatives | Rapprocher chaque total des dossiers sources et tester les permissions |

## Avant un pilote communal

1. Choisir une commune volontaire et un service précis, par exemple l’éclairage public. Faire valider l’ordre d’intervention et la liste des responsables par ce service.
2. Isoler les données d’essai. Retirer les identifiants publics de test, déployer un serveur HTTPS, définir les sauvegardes et la durée de conservation, puis faire auditer les habilitations.
3. Tester sur des téléphones physiques, y compris un modèle d’entrée de gamme et un réseau instable. Mesurer le temps de dépôt, les erreurs de localisation, le délai de première réponse et les réouvertures.
4. Intégrer uniquement les sources autorisées. Les titres officiels, la signature, les alertes d’urgence, la santé, les paiements et les registres réclament des partenaires et des procédures de validation propres à chaque service. Les signalements WATANI ne déclenchent aucun secours.

Le prototype réunit les espaces de travail dans une application. La séparation en applications citoyenne, professionnelle et de pilotage sera à décider selon les utilisateurs et les contraintes du pilote.

## Fichiers de référence pour la démonstration 0.5

| Lot | Code et vérification |
| --- | --- |
| 1 | `src/account.js`, `src/evidence.js` et contrôle du reçu dans `tools/recus.py` |
| 2 | `src/atlas.js`, `src/overlays.js` et test du curseur dans `tools/sites.py` |
| 3 | `src/dossiers.js`, `services.json`, brouillons et transactions du dépôt |
| 4 | `workflow.js`, `src/dispatch.js`, `src/live.js` et reprise hors ligne |
| 5 | `planning.js`, `src/sites.js`, `src/territory.js` et contre-calcul dans `server/gis` |
| 6 | `src/intent.js`, `src/settings.js`, `src/city.js`, `src/hub.js` et abonnements |
| 7 | `server/api.mjs`, `server/live.mjs`, `server/test.mjs` et essai à quatre comptes dans `tools/direct.py` |

Les démonstrations s’appuient sur une base commune. Les sept personnes devront encore réaliser et expliquer leurs propres contributions, avec accord de l’enseignant sur la taille du groupe.
