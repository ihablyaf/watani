// Simulation volontaire, isolée du serveur et de ses utilisateurs.
import { initialBoard, changeBoard, visibleBoard } from "../civic";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  scopes,
  pilot,
  canRead,
  checkNew,
  checkNote,
  nextSteps,
  summary,
  roles,
  photoOK,
} from "../workflow";
import places from "../data/places.json";
import villages from "../data/villages.json";
import { communeAt } from "./geography";
import { casaCases, outsideCasa } from "./casablanca";
export async function simulate(path, token, body) {
  const [, role] = token.split(":");
  const region = scopes[role] || "";
  const casaDemo = true;
  const key = "watani-casa-v1";
  const boardKey = "demo-board-casa";
  const user = {
    local: true,
    casaDemo,
    role,
    region,
    id: "local-" + role + region + "-casa",
    name:
      role === "citoyen"
        ? "Salma Amrani"
        : role === "agent"
          ? "Yassine Idrissi"
          : roles[role] + (region ? " · " + places[region].name : ""),
    email: "Données enregistrées sur cet appareil",
  };
  let cases = JSON.parse(await AsyncStorage.getItem(key));
  if (!cases || path === "restart-casa") {
    cases = casaCases();
    await AsyncStorage.setItem(key, JSON.stringify(cases));
    if (path === "restart-casa") return {};
  }
  cases ??= [];

  const board =
    JSON.parse((await AsyncStorage.getItem(boardKey)) || "null") ||
    initialBoard();
  if (path === "board") {
    const error = changeBoard(board, user, body, places);
    if (error) throw Error(error);
    await AsyncStorage.setItem(boardKey, JSON.stringify(board));
    return { ok: true };
  }
  if (path === "state")
    return {
      user,

      stats:
        role === "national"
          ? summary(cases.filter((c) => c.area === pilot))
          : undefined,
      board: visibleBoard(board, user),
      cases: cases
        .filter((c) => canRead(user, c))
        .map(({ internal, ...c }) =>
          role === "citoyen" ? c : { ...c, internal: internal || [] },
        ),
    };
  if (path === "logout") return {};
  if (path === "cases") {
    if (
      (body.area && body.area !== pilot) ||
      outsideCasa(body.place, communeAt)
    )
      throw Error("La démo est limitée à Casablanca.");
    body = { ...body, area: pilot };
    const error = checkNew(body, places, villages);
    if (role !== "citoyen" || error) throw Error(error || "Accès refusé.");
    const id = cases.length + 1;
    cases.unshift({
      ...body,
      id,
      uid: user.id,
      name: user.name,
      status: "Déposé",
      history: [
        { role, status: "Déposé", note: "Demande enregistrée", at: Date.now() },
      ],
    });
    await AsyncStorage.setItem(key, JSON.stringify(cases));
    return { id };
  }
  const c = cases.find((c) => c.id === Number(path.split("/")[1]));
  if (path.startsWith("coordination/")) {
    if (
      !c ||
      role === "citoyen" ||
      !canRead(user, c) ||
      !body.note.trim() ||
      body.note.length > 600
    )
      throw Error("Message indisponible ou trop long.");
    (c.internal ??= []).push({ role, note: body.note.trim(), at: Date.now() });
    await AsyncStorage.setItem(key, JSON.stringify(cases));
    return { ok: true };
  }
  if (!c || !nextSteps(user, c).includes(body.status))
    throw Error("Action indisponible.");
  if (!photoOK(body.photo) || (body.photo && body.status !== "À contrôler"))
    throw Error("Photo invalide.");
  if (!checkNote(body.status, body.note))
    throw Error("Ajoutez une réponse de 3 à 800 caractères.");
  c.status = body.status;
  c.history.push({
    role,
    status: c.status,
    photo: body.photo || null,
    note:
      body.note.trim() ||
      (c.status === "Confirmé" ? "Résolution confirmée" : "") ||
      (body.status === "Intervention"
        ? "Intervention démarrée"
        : "Examen du dossier"),
    at: Date.now(),
  });
  await AsyncStorage.setItem(key, JSON.stringify(cases));
  return { id: c.id };
}
