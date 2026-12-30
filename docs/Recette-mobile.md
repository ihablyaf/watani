# WATANI 0.2 • Rapport de tests

La vérification porte sur le prototype local et utilise uniquement des données fictives. Les tests REST créent une base SQLite en mémoire, indépendante des dossiers de démonstration.

## Tests automatisés de l’API et des données

Commande depuis la racine du projet : `npm test`. Les six tests sont passés.

| Essai | Résultat observé |
| --- | --- |
| Identité | La lecture sans session et le mot de passe erroné ont été refusés. |
| Dossiers | Un autre citoyen ne voit pas le dossier. Une réponse à la demande de complément conserve la référence. La clôture bloque les transitions suivantes. |
| Rendez-vous | Le second dépôt au même horaire a été refusé. Le refus du premier dossier a libéré le créneau. |
| Validation | Un type de service inconnu a été rejeté. Après déconnexion, la session a cessé de fonctionner. |
| Atlas | Le répertoire contient 12 régions, 75 provinces et préfectures, 1 503 communes et 33 189 douars. Le contrôle signale un unique contour communal absent, celui de Sidi Mohamed Benmansour. |
| Affectation | Un dossier à Marrakech est transmis à l’équipe 07. L’équipe 12 ne voit pas ce dossier et ne peut pas y intervenir. Le technicien ne peut pas valider son propre travail. L’agent peut demander une reprise puis clôturer. |

## Navigation tactile dans le navigateur

Essais réalisés sous Edge en vue mobile 390 × 840. Lancer l’application sur le port 4200, installer le paquet Python Playwright et exécuter `python tools/parcours.py` avec Edge installé.

- Le passage du Maroc à Marrakech-Safi, à la préfecture puis à la commune fonctionne. Les commandes de zoom, le recentrage et le changement de vue 2D/3D ont été essayés.
- La recherche en arabe du douar اجنانات affiche le rattachement à Bni Boufrah et précise que le tracé correspond à la commune.
- En simulation hors ligne, le même dossier a été suivi du dépôt au contrôle final par changement de rôle. Le compte rendu et la décision apparaissent dans le suivi du citoyen.

## Vérifications complémentaires prévues

Comparer la lisibilité sur un téléphone physique d’entrée de gamme et sur iPhone. Tester les variations de taille de texte, le redémarrage du téléphone avec un brouillon, les coupures réseau au moment de l’envoi et la consommation de mémoire sur une longue session. Faire relire les attributions territoriales avant tout usage institutionnel.

## APK sur émulateur Android

Installation et lancement vérifiés sur un émulateur Android API 37, x86_64, écran de 1 080 × 2 400 pixels. Depuis la carte en relief, trois appuis successifs ouvrent Marrakech-Safi, la préfecture puis la commune de Marrakech. Le passage au compte citoyen hors ligne a conservé ce territoire dans le formulaire. La saisie au clavier du repère Bab Doukkala et du problème « Lampadaire en panne » a créé le dossier WT–0001 avec le statut Déposé. Les captures de cette session se trouvent dans le dossier android voisin. La suite du traitement par trois rôles a été vérifiée en vue mobile Web.
