import { photoOK, pilot } from "./workflow.js";
// Projets d'exercice, sans lien avec une opération publique réelle.
export function initialBoard() {
  const areas = [
    "01.511.01.0",
    "02.411.01.23",
    "03.231.01.0",
    "04.421.01.0",
    "05.091.01.01",
    "06.141.01.0",
    "07.351.01.0",
    "08.201.01.05",
    "09.001.01.01",
    "10.261.01.03",
    "11.321.01.03",
    "12.391.01.01",
  ];
  const titles = [
    "Passerelle piétonne",
    "Réseau d’irrigation",
    "Bibliothèque de quartier",
    "Parc accessible",
    "Transport scolaire",
    "Piste cyclable",
    "Éclairage de quartier",
    "Point d’eau collectif",
    "Centre de santé",
    "Marché couvert",
    "Terrain de sport",
    "École de proximité",
  ];
  return areas.map((area, i) => ({
    id: i + 1,
    type: "Projet",
    area,
    title: titles[i],
    budget: 350000 + i * 80000,
    spent: 0,
    progress: 0,
    owner: "Commune pilote",
    due: null,
    voters: [],
    events: [],
    closed: false,
  }));
}
export function visibleBoard(board, user) {
  return board
    .filter((x) => !user.casaDemo || x.area === pilot)
    .map(({ voters, followers = [], ...item }) => ({
      ...item,
      following: followers.includes(user.id),
      count: voters.length,
      voted: voters.includes(user.id),
    }));
}
export function changeBoard(board, user, input, places) {
  const { action, id, title, area, type, budget, spent, progress, note } =
    input || {};
  const valid = (v, n, max) =>
    typeof v === "string" && v.trim().length >= n && v.trim().length <= max;
  const manager = user.role === "agent" || user.role === "responsable";
  const territory = (k) =>
    (!user.casaDemo || k === pilot) &&
    (user.role === "agent" ||
      (!!user.region && k.startsWith(user.region + ".")));
  if (!photoOK(input?.photo)) return "Image de chantier invalide.";
  const event = {
    photo: input?.photo || null,
    note: note?.trim?.(),
    at: Date.now(),
    role: user.role,
  };
  if (action === "publish") {
    if (
      !manager ||
      !valid(area, 7, 15) ||
      !Object.prototype.hasOwnProperty.call(places, area) ||
      !territory(area)
    )
      return "Commune hors de votre compétence.";
    if (
      !["Projet", "Avis"].includes(type) ||
      !valid(title, 4, 85) ||
      !valid(note, 5, 500)
    )
      return "Précisez le titre et le contenu de la publication.";
    if (
      type === "Projet" &&
      (!Number.isSafeInteger(budget) || budget < 1 || budget > 1e12)
    )
      return "Indiquez un budget entier positif en dirhams.";
    if (
      type === "Projet" &&
      input.due &&
      (typeof input.due !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(input.due) ||
        !Number.isFinite(Date.parse(input.due)) ||
        new Date(input.due).toISOString().slice(0, 10) !== input.due)
    )
      return "Date de livraison invalide.";
    if (type === "Projet" && input.owner && !valid(input.owner, 2, 80))
      return "Indiquez un responsable de 2 à 80 caractères.";
    board.unshift({
      owner: type === "Projet" ? input.owner || "Commune pilote" : null,
      due: type === "Projet" ? input.due || null : null,
      id: Math.max(0, ...board.map((i) => i.id)) + 1,
      area,
      title: title.trim(),
      type,
      budget: type === "Projet" ? budget : 0,
      spent: 0,
      progress: 0,
      voters: [],
      events: [event],
      closed: false,
    });
    return;
  }
  const item = board.find(
    (i) => i.id === id && (!user.casaDemo || i.area === pilot),
  );
  if (
    item &&
    action === "follow" &&
    item.type === "Projet" &&
    user.role === "citoyen"
  ) {
    const followers = (item.followers ??= []);
    const index = followers.indexOf(user.id);
    if (index < 0) followers.push(user.id);
    else followers.splice(index, 1);
    return;
  }
  if (!item || item.closed) return "Publication indisponible ou clôturée.";
  if (action === "support" && user.role === "citoyen") {
    const i = item.voters.indexOf(user.id);
    if (i < 0) item.voters.push(user.id);
    else item.voters.splice(i, 1);
    return;
  }
  if (!manager || !territory(item.area) || !valid(note, 3, 500))
    return "Accès refusé ou message manquant.";
  if (action === "update" && item.type === "Projet") {
    if (
      !Number.isInteger(progress) ||
      progress < item.progress ||
      progress > 100 ||
      !Number.isSafeInteger(spent) ||
      spent < item.spent ||
      spent > item.budget
    )
      return "Vérifiez le pourcentage et les dépenses cumulées. Ils ne peuvent pas diminuer ou dépasser le plafond.";
    item.progress = progress;
    item.spent = spent;
    item.closed = progress === 100;
    Object.assign(event, { progress, spent });
  } else if (action === "close" && item.type === "Avis") {
    item.closed = true;
  } else return "Action indisponible.";
  item.events.push(event);
}
