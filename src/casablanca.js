// Scénario pédagogique. Les points et les incidents sont fictifs.
export const casa = "06.141.01.0";
export function outsideCasa(place, communeAt) {
  if (
    typeof place !== "string" ||
    !/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(place)
  )
    return false;
  return communeAt(...place.split(",").map(Number)) !== casa;
}
const examples = [
  [
    "Maârif",
    8,
    "33.5839, -7.6398",
    "Une fuite traverse le trottoir devant le marché.",
    0,
    14,
  ],
  [
    "Bourgogne",
    2,
    "33.5989, -7.6486",
    "Un nid-de-poule gêne les bus près de l’arrêt.",
    1,
    2,
  ],
  [
    "Hay Mohammadi",
    14,
    "33.5904, -7.5612",
    "Trois lampadaires sont éteints sur le chemin de l’école.",
    2,
    3,
  ],
  [
    "Aïn Diab",
    12,
    "33.5922, -7.6756",
    "Des sacs encombrent l’accès à la promenade.",
    3,
    1,
  ],
  [
    "Derb Sultan",
    2,
    "33.5684, -7.6065",
    "Des dalles descellées bloquent le passage des poussettes.",
    4,
    2,
  ],
  [
    "Roches Noires",
    8,
    "33.6041, -7.5864",
    "De l’eau s’écoule d’un raccord près du jardin.",
    5,
    4,
  ],
];
export function casaCases(now = Date.now()) {
  return examples.map(([district, kind, place, text, step, hours], i) => {
    const stages = [
      ["citoyen", "Déposé", "Signalement reçu à " + district],
      ["agent", "En cours", "Localisation vérifiée et dossier ouvert."],
      [
        "agent",
        "Affecté",
        "Intervention confiée à l’équipe Casablanca-Settat.",
      ],
      ["technicien", "Intervention", "Équipe sur place, zone balisée."],
      [
        "technicien",
        "À contrôler",
        i === 4
          ? "Dalles remplacées et passage dégagé."
          : "Raccord remplacé, écoulement arrêté.",
      ],
      [
        "agent",
        "Validé",
        "Contrôle effectué. En attente du retour du citoyen.",
      ],
    ];
    const history = stages
      .slice(0, step + 1)
      .map(([role, status, note], j) => ({
        role,
        status,
        note,
        at: now - (hours + step - j) * 3600000,
      }));
    return {
      id: i + 1,
      uid: "local-citoyen-casa",
      name: "Salma Amrani",
      area: casa,
      topic: [
        "Fuite d’eau",
        "Nid-de-poule",
        "Éclairage public",
        "Dépôt sauvage",
        "Trottoir abîmé",
        "Fuite d’eau",
      ][i],
      district,
      kind,
      place,
      details: district + " · " + text,
      priority: i === 0 ? "Prioritaire" : "Normale",
      status: history.at(-1).status,
      history,
    };
  });
}
