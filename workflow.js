// Règles communes au serveur, à l'interface et au simulateur embarqué.
export const technical = [2, 8, 12, 14];
export const pilot = "07.351.01.0";
export const scopes = {
  province: pilot.slice(0, 6),
  commune: pilot,
  chef: pilot,
  national: null,
};
export const roles = {
  national: "Administration nationale",
  responsable: "Responsable régional",
  province: "Responsable provincial",
  commune: "Responsable communal",
  chef: "Chef de service technique",
  agent: "Agent de coordination",
  technicien: "Équipe de terrain",
  citoyen: "Citoyen",
};
export function deadline(c, now = Date.now()) {
  const hours = c.priority === "Prioritaire" ? 12 : 48;
  const due = c.history.at(-1).at + hours * 3600000;
  const open = !["Validé", "Refusé", "Confirmé", "À compléter"].includes(
    c.status,
  );
  return { due, hours, late: open && now >= due, open };
}
export function summary(cases) {
  const regions = {};
  for (const c of cases) {
    const k = c.area?.slice(0, 2) || "Autres";
    const group = (regions[k] ??= { count: 0, late: 0, done: 0 });
    group.count++;
    if (deadline(c).late) group.late++;
    if (["Confirmé", "Validé"].includes(c.status)) group.done++;
  }
  return regions;
}
export function photoOK(photo) {
  return (
    photo == null ||
    (typeof photo === "string" &&
      photo.length <= 180000 &&
      /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo))
  );
}
export function canRead(user, c) {
  if (user.role === "citoyen") return c.uid === user.id;
  if (user.role === "national") return false;
  if (user.role === "province")
    return !!user.region && c.area?.startsWith(user.region + ".");
  if (user.role === "commune" || user.role === "chef")
    return (
      !!user.region &&
      c.area === user.region &&
      (user.role !== "chef" || technical.includes(c.kind))
    );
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
  if (
    user.role === "citoyen" &&
    c.status === "Validé" &&
    technical.includes(c.kind)
  )
    return ["Confirmé", "Réouvert"];
  if (c.status === "Réouvert" && user.role !== "citoyen") return ["En cours"];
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
  if (!photoOK(body.photo)) return "Image JPEG invalide ou trop volumineuse.";
  if (
    body.priority != null &&
    !["Normale", "Prioritaire"].includes(body.priority)
  )
    return "Priorité inconnue.";
  const { kind, place, details, area, village } = body;
  if (
    !Number.isInteger(kind) ||
    kind < 0 ||
    kind >= 21 ||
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
    (["En cours", "Intervention", "Confirmé"].includes(status) ||
      note.trim().length >= 3)
  );
}
export const statusList = [
  "Confirmé",
  "Réouvert",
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
  Confirmé: "Confirmer la résolution",
  Réouvert: "Rouvrir le dossier",
  Déposé: "Envoyer le complément",
  "En cours": "Prendre en charge",
  "À compléter": "Demander un complément",
  Validé: "Valider",
  Refusé: "Refuser",
  Affecté: "Confier à l’équipe régionale",
  Intervention: "Démarrer l’intervention",
  "À contrôler": "Transmettre le compte rendu",
};
