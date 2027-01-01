# WATANI · Soutenance en français

**Durée proposée de 12 minutes, démonstration comprise.** Préparer trois sessions séparées sur la même API pour montrer un dossier partagé. Sur un seul téléphone, choisir la simulation locale et changer de rôle via le bandeau. Le QR de contrôle nécessite le serveur. Utiliser des données fictives. Les temps incluent la manipulation des écrans.

## 1 · Identité et accès, de 0 à 1 min 20

*Afficher l’accueil, les réglages, puis le compte de Salma.*

Un lampadaire est en panne près d’une école à Casablanca. Une habitante veut le signaler. Comment peut-elle savoir quel service a reçu sa demande et si quelqu’un est intervenu ? C’est la question qui a guidé notre projet.

WATANI est un prototype étudiant de services locaux. On peut consulter la carte sans compte. Pour déposer un dossier, on se connecte. Chaque habitant retrouve ses propres demandes. Les agents disposent de comptes distincts. Sur la version connectée, le serveur vérifie les droits à chaque opération.

## 2 · Cartographie, de 1 min 20 à 3 min

*Ouvrir Carte. Chercher Casablanca, sélectionner la commune, zoomer et toucher une rue. Ouvrir Comparer, déplacer le curseur des mosaïques de 2018 et 2024, puis revenir au plan.*

La carte rassemble douze régions, 75 provinces et préfectures et 1 503 communes. Nous disposons de contours pour 1 502 communes. Lorsqu’un contour manque, l’application montre la province et le signale. Les noms des douars permettent de retrouver leur commune, sans inventer de coordonnées précises.

Le repère est modifiable. L’habitante peut aussi remplacer sa position par un nom de rue. La mesure entre deux points donne une distance à vol d’oiseau. Les deux mosaïques satellites permettent une comparaison visuelle. Les noms affichés restent ceux du plan actuel.

## 3 · Dépôt, de 3 à 4 min 30

*Toucher Signaler un problème et sélectionner Éclairage public. Saisir « Avenue de la démo » et « Lampadaire en panne près de l’école ». Choisir Prioritaire, joindre une image d’essai et envoyer. Lire la référence.*

Le catalogue regroupe neuf démarches. Nous choisissons un motif parmi les 17 proposés ou « Autre » pour préciser le problème. Ici, le dossier concerne l’énergie. Une photo reste facultative. Le téléphone réduit l’image avant de l’envoyer. Le premier événement de l’historique donne la date et la référence du dépôt.

La priorité haute déclenche un indicateur de retard après douze heures sans mise à jour. Pour une priorité normale, le seuil est de quarante-huit heures. Nous avons choisi ces valeurs pour l’exercice. Elles ne constituent pas des délais réglementaires.

## 4 · Intervention, de 4 min 30 à 7 min

*Passer au compte communal de Casablanca. Observer la file en direct, prendre en charge le dossier puis donner la consigne « Vérifier le luminaire ». Passer à l’équipe 06, démarrer et envoyer le compte rendu « Ampoule remplacée ». Faire valider le résultat par le compte communal. Revenir au citoyen et observer le nouveau statut.*

La commune peut examiner ce dossier parce qu’il concerne son territoire. Le chef technique voit les catégories de son service. L’équipe de terrain reçoit les interventions affectées à sa région. Elle peut joindre une preuve de réalisation. Une autre personne contrôle le résultat. Les agents peuvent échanger des notes internes qui restent distinctes du compte rendu visible par le citoyen.

Après validation, l’habitante peut confirmer ou expliquer pourquoi la panne persiste. Une réouverture garde le même numéro. L’historique permet de comprendre le parcours, y compris lorsqu’il faut intervenir une seconde fois.

## 5 · Accès rural, de 7 à 8 min 40

*Ouvrir Monde rural, choisir Centre de santé et fixer un seuil de 5 km. Comparer une réduction de 2 km à une réduction de 4 km et modifier un budget.*

Nous avons voulu montrer comment comparer des hypothèses avant d’investir. Le calcul prend les douars dont la distance moyenne dépasse cinq kilomètres. Il compte ensuite ceux qui atteindraient le seuil si on raccourcissait cette distance de deux ou quatre kilomètres.

Le ratio divise le budget par la population de ces douars. Il ne mesure pas le nombre de personnes qui utiliseront un équipement. Les distances manquantes sont exclues. Un autre écran permet de placer deux sites sur la carte et de comparer les populations des communes proches. Chaque commune y est représentée par un seul point. Il faudrait un réseau routier et des observations locales pour étudier un chantier précis.

## 6 · Langues et participation, de 8 min 40 à 10 min 10

*Dans Guide WATANI, saisir « تسرب الماء ». Ouvrir ensuite un projet et montrer le soutien réversible.*

Le guide compare les mots et des groupes de trois caractères à des exemples de démarches. Il reconnaît certaines formulations courtes en arabe ou en darija. Les suggestions proviennent du catalogue. Une personne doit toujours vérifier le choix avant de déposer une demande.

Le volet collectif permet de consulter des projets et des avis. Un habitant peut soutenir un projet ou retirer son soutien. Les avis permettent de proposer une action bénévole.

## 7 · Pilotage, tests et conclusion, de 10 min 10 à 12 min

*Ouvrir Pilotage avec le compte national. Afficher les totaux, puis montrer le rapport de tests.*

Le tableau national donne le nombre de dépôts, de résolutions et de retards à Casablanca. Ce compte n’accède ni aux photos ni aux noms des habitants. Le rôle distinct de coordination conserve une vue des dossiers de Casablanca pour la démonstration.

Nous avons testé les droits d’accès, les transitions, les motifs et les budgets. La version connectée utilise une API Node et SQLite. Un signal WebSocket demande aux écrans de relire les données autorisées. Nous avons aussi interrompu le réseau du technicien et vérifié la transmission du compte rendu à la reconnexion. La simulation conserve ses dossiers sur un seul appareil. Les deux espaces restent séparés.

Le premier test terrain que nous proposons concerne l’éclairage public d’une commune volontaire. Nous mesurerions le temps de dépôt, la première réponse et le taux de réouverture. Pour l’habitante qui avait signalé la panne, le critère de réussite reste simple. Elle retrouve sa demande, sait qui l’a traitée et peut dire si la rue est de nouveau éclairée.
