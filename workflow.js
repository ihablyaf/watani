// Règles communes au serveur, à l'interface et au simulateur embarqué.
export const technical = [2, 8, 12, 14];
export function canRead(user, c) {
  if (user.role === "citoyen") return c.uid === user.id;
  if (user.role === "responsable")
    return !!user.region && !!c.area?.startsWith(user.region + ".");
  if (user.role === "agent") return true;
  return (
    user.role === "technicien" &&
    !!user.region &&
    technical.includes(c.kind) &&
    c.area?.startsWith(user.region + ".") &&
    ["Affecté", "Intervention", "À contrôler"].includes(c.status)
  );
}
export function nextSteps(user, c) {
  if (!canRead(user, c)) return [];
  if (user.role === "citoyen")
    return c.status === "À compléter" ? ["Déposé"] : [];
  if (user.role === "technicien")
    return (
      { Affecté: ["Intervention"], Intervention: ["À contrôler"] }[c.status] ||
      []
    );
  return (
    {
      Déposé: ["En cours"],
      "En cours":
        technical.includes(c.kind) && c.area
          ? ["Affecté", "À compléter", "Refusé"]
          : ["Validé", "À compléter", "Refusé"],
      "À contrôler": ["Validé", "Affecté"],
    }[c.status] || []
  );
}
export function availableSlots(cases) {
  const occupied = new Set(
    cases.filter((c) => c.status !== "Refusé").map((c) => c.slot),
  );
  const result = [];
  for (let i = 1; i <= 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    if ([0, 6].includes(date.getDay())) continue;
    for (const hour of ["09", "11", "14"]) {
      const slot = date.toLocaleDateString("fr-FR") + " · " + hour + "h00";
      if (!occupied.has(slot)) result.push(slot);
    }
  }
  return result;
}
export function checkNew(body, places, villages) {
  const { kind, place, details, area, village } = body;
  if (
    !Number.isInteger(kind) ||
    kind < 0 ||
    kind >= 16 ||
    typeof place !== "string" ||
    place.trim().length < 2 ||
    place.trim().length > 120 ||
    typeof details !== "string" ||
    details.trim().length < 5 ||
    details.trim().length > 800
  )
    return "Renseignez les deux champs, dont une description de 5 à 800 caractères.";
  if (
    (technical.includes(kind) || area != null) &&
    (typeof area !== "string" ||
      area.length <= 6 ||
      !Object.prototype.hasOwnProperty.call(places, area))
  )
    return "Sélectionnez une commune sur la carte.";
  if (village != null && !villages[area]?.some((row) => row[2] === village))
    return "Ce douar ne correspond pas à la commune.";
}
export function checkNote(status, note) {
  return (
    typeof note === "string" &&
    note.trim().length <= 800 &&
    (["En cours", "Intervention"].includes(status) || note.trim().length >= 3)
  );
}
export const statusList = [
  "Déposé",
  "En cours",
  "À compléter",
  "Affecté",
  "Intervention",
  "À contrôler",
  "Validé",
  "Refusé",
];
export const labels = {
  Déposé: "Envoyer le complément",
  "En cours": "Prendre en charge",
  "À compléter": "Demander un complément",
  Validé: "Valider",
  Refusé: "Refuser",
  Affecté: "Confier à l’équipe régionale",
  Intervention: "Démarrer l’intervention",
  "À contrôler": "Transmettre le compte rendu",
};
