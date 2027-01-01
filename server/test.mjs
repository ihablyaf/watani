import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createApi } from "./api.mjs";
import { communeAt } from "../src/geography.js";
import anchors from "../data/anchors.json" with { type: "json" };
import places from "../data/places.json" with { type: "json" };
import villages from "../data/villages.json" with { type: "json" };
import shapes from "../data/shapes.json" with { type: "json" };
const server = createApi(":memory:").listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
after(() => server.close());
async function call(path, token, body, expected = 200) {
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/" + path,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      method: body ? (path.startsWith("cases/") ? "PATCH" : "POST") : "GET",
      body: JSON.stringify(body),
    },
  );
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
}
const login = async (email, name) =>
  (
    await call("login", "", {
      email: email + "@watani.test",
      password: "Watani26!",
      name,
    })
  ).token;
const item = {
  kind: 3,
  topic: "Renouvellement",
  place: "Rue 12",
  details: "Lampe cassée",
};
test("Accès anonyme et identifiants invalides", async () => {
  await call("state", "", undefined, 401);
  await call(
    "login",
    "",
    { email: "agent@watani.test", password: "wrong-pass" },
    401,
  );
});
test("Casablanca · huit comptes, six cas partagés et limites du pilote", async () => {
  for (const [role, email] of Object.entries(demoAccounts)) {
    const t = await login(email);
    const { user, cases, stats, board } = await call("state", t);
    assert.equal(user.role, role);
    assert.equal(user.casaDemo, true);
    assert.equal(user.region, scopes[role]);
    assert.equal(
      cases.length,
      role === "national" ? 0 : role === "technicien" ? 3 : 6,
    );
    assert.ok(
      cases.every((c) => c.area === pilot && c.district && c.history.length),
    );
    assert.ok(board.length && board.every((p) => p.area === pilot));
    if (role === "national") assert.deepEqual(Object.keys(stats), ["06"]);
  }
  for (const name of ["terrain07", "region04", "region07"])
    await call(
      "login",
      "",
      { email: name + "@watani.test", password: "Watani26!" },
      401,
    );
  const citizen = await login("salma");
  await call("cases", citizen, { ...item, area: "07.351.01.0" }, 400);
  await call(
    "cases",
    citizen,
    { ...item, area: pilot, place: "31.62950, -7.98110" },
    400,
  );
  const outsider = await login("outsider", "Hors Casablanca");
  const { id } = await call(
    "cases",
    outsider,
    { ...item, area: "07.351.01.0" },
    201,
  );
  for (const name of ["region06", "agent", "chef", "commune", "province"]) {
    const t = await login(name);
    assert.ok(!(await call("state", t)).cases.some((c) => c.id === id));
    await call("cases/" + id, t, { status: "En cours" }, 404);
  }
  const national = await call("state", await login("national"));
  assert.deepEqual(Object.keys(national.stats), ["06"]);
});
test("Confidentialité, rôles et cycle avec complément", async () => {
  const a = await login("salma"),
    b = await login("test", "Test"),
    staff = await login("agent");
  const { id } = await call("cases", a, item, 201),
    path = "cases/" + id;
  assert.equal((await call("state", b)).cases.length, 0);
  await call(path, b, { status: "En cours" }, 404);
  await call(path, a, { status: "Validé" }, 409);
  await call("cases", staff, item, 403);
  await call(path, staff, { status: "En cours" });
  await call(path, staff, { status: "À compléter", note: "Numéro ?" });
  await call(path, a, { status: "Déposé", note: "120" });
  await call(path, staff, { status: "En cours" });
  await call(path, staff, { status: "Validé" }, 400);
  await call(path, staff, { status: "Validé", note: "Terminé" });
  const c = (await call("state", a)).cases[0];
  assert.equal(c.status, "Validé");
  assert.equal(c.history.length, 6);
  await call(path, staff, { status: "Refusé", note: "Erreur" }, 409);
});
test("Les services retirés ne peuvent plus recevoir de demandes", async () => {
  const token = await login("salma");
  for (const kind of [1, 4, 6, 7, 9, 10, 11, 16, 17, 18, 19, 20]) {
    await call("cases", token, { ...item, kind, slot: "09h00" }, 400);
  }
  assert.ok(!("slots" in (await call("state", token))));
});
test("Motif obligatoire, cohérent avec le service et visible après dépôt", async () => {
  const token = await login("salma");
  const row = { ...item, kind: 22, area: "06.141.01.0" };
  for (const topic of [undefined, "", "Fuite d’eau", "Autre", "Autre ·   "])
    await call("cases", token, { ...row, topic }, 400);
  const topic = "Autre · Cabine endommagée";
  const { id } = await call("cases", token, { ...row, topic }, 201);
  assert.equal(
    (await call("state", token)).cases.find((c) => c.id === id).topic,
    topic,
  );
});
test("Validation et révocation de la session", async () => {
  const a = await login("salma");
  await call("cases", a, { ...item, kind: 21 }, 400);
  await call("logout", a, {});
  await call("state", a, undefined, 401);
});
test("Atlas et correspondances des territoires", () => {
  const ids = Object.keys(places);
  assert.deepEqual(
    [2, 6, 10].map(
      (n, i) =>
        ids.filter((x) => (i === 2 ? x.length > 6 : x.length === n)).length,
    ),
    [12, 75, 1503],
  );
  assert.deepEqual(
    ids.filter((k) => !shapes[k]),
    ["04.281.05.11"],
  );
  assert.equal(Object.values(villages).flat().length, 33189);
  for (const id of ids)
    if (id.length > 6)
      assert.ok(places[id.slice(0, 6)] && places[id.slice(0, 2)]);
});
test("Affectation régionale, reprise et contrôle", async () => {
  const citizen = await login("atlas", "Test atlas"),
    staff = await login("agent"),
    m = await login("terrain06"),
    other = await login("national");
  const issue = {
    kind: 2,
    topic: "Nid-de-poule",
    place: "Maârif",
    details: "Lampe en panne",
    area: pilot,
  };
  await call("cases", citizen, { ...issue, area: "07" }, 400);
  await call("cases", citizen, { ...issue, village: "absent" }, 400);
  const { id } = await call("cases", citizen, issue, 201),
    path = "cases/" + id;
  const move = (user, status, expected) =>
    call(path, user, { status, note: "Observation" }, expected);
  await move(m, "Intervention", 404);
  await move(staff, "En cours");
  await move(staff, "Validé", 409);
  await move(staff, "Affecté");
  assert.equal((await call("state", other)).cases.length, 0);
  await move(other, "Intervention", 404);
  await move(m, "Intervention");
  await move(m, "À contrôler");
  await move(m, "Validé", 409);
  await move(staff, "Affecté");
  await move(m, "Intervention");
  await move(m, "À contrôler");
  await move(staff, "Validé");
  assert.ok(!(await call("state", m)).cases.some((c) => c.id === id));
  const c = (await call("state", citizen)).cases[0];
  assert.equal(c.history.length, 9);
  assert.equal(c.status, "Validé");
});
test("Positions des communes et recherche locale", () => {
  assert.equal(communeAt(31.6295, -7.9811), "07.351.01.0");
  assert.equal(communeAt(0, 0), null);
  const wrong = [];
  for (const [k, [x, y]] of Object.entries(anchors)) {
    if (k.length > 6 && communeAt(37 - y / 1e5, x / 87000 - 18) !== k)
      wrong.push(k);
  }
  assert.deepEqual(wrong, []);
});
test("Publications, plafonds et confidentialité du vote", async () => {
  const manager = await login("region06"),
    other = await login("national"),
    person = await login("salma");
  const body = {
    action: "publish",
    type: "Projet",
    title: "Éclairage public",
    note: "Place de démonstration",
    area: pilot,
    budget: 50000,
  };
  await call("board", other, body, 400);
  await call("board", person, body, 400);
  await call("board", manager, body);
  const id = (await call("state", person)).board[0].id;
  await call("board", person, { action: "support", id });
  const first = (await call("state", person)).board[0];
  assert.equal(first.voted, true);
  assert.equal(first.count, 1);
  assert.equal(first.voters, undefined);
  const update = {
    action: "update",
    id,
    spent: 20000,
    progress: 50,
    note: "Installation",
  };
  await call("board", manager, update);
  await call("board", manager, { ...update, progress: 22 }, 400);
  await call("board", manager, { ...update, spent: 50001 }, 400);
  await call("board", other, update, 400);
  await call("board", manager, { ...update, progress: 100 });
  await call("board", person, { action: "support", id }, 400);
});
test("L’agence régionale ne voit que son territoire", async () => {
  const a = await login("salma"),
    m = await login("region06"),
    other = await login("national");
  const { id } = await call(
    "cases",
    a,
    {
      kind: 8,
      topic: "Fuite d’eau",
      place: "Place du marché",
      details: "Fuite fictive",
      area: pilot,
    },
    201,
  );
  await call("cases/" + id, other, { status: "En cours" }, 404);
  assert.equal(
    (await call("state", other)).cases.some((c) => c.id === id),
    false,
  );
  await call("cases/" + id, m, { status: "En cours" });
  await call("cases/" + id, m, {
    status: "Affecté",
    note: "Vérifier le raccord",
  });
  assert.ok(
    (await call("state", await login("terrain06"))).cases.some(
      (c) => c.id === id,
    ),
  );
});
import { deadline, pilot, scopes, demoAccounts } from "../workflow.js";
test("Pilote communal, preuves, reprise citoyenne et bilan agrégé", async () => {
  const citizen = await login("salma"),
    province = await login("province"),
    commune = await login("commune"),
    chief = await login("chef"),
    technician = await login("terrain06"),
    national = await login("national");
  const row = {
    ...item,
    kind: 2,
    topic: "Nid-de-poule",
    area: pilot,
    priority: "Prioritaire",
  };
  await call(
    "cases",
    citizen,
    { ...row, photo: "data:text/html;base64,abc" },
    400,
  );
  const foreign = await call(
    "cases",
    await login("outside", "Autre commune"),
    { ...row, area: "01.511.01.0" },
    201,
  );
  await call("cases/" + foreign.id, province, { status: "En cours" }, 404);
  await call("cases/" + foreign.id, commune, { status: "En cours" }, 404);
  const { id } = await call("cases", citizen, row, 201);
  const path = "cases/" + id;
  const getCase = async (token) =>
    (await call("state", token)).cases.find((x) => x.id === id);
  const c = await getCase(citizen);
  assert.equal(deadline(c, c.history[0].at + 12 * 3600000).late, true);
  assert.equal((await getCase(chief)).receipt, undefined);

  assert.deepEqual(await call("verify", province, { code: c.receipt }), {
    id,
    status: "Déposé",
  });
  await call("verify", province, { code: "x" }, 400);
  await call(path, national, { status: "En cours" }, 404);
  await call(path, commune, { status: "En cours" });
  await call(path, chief, { status: "Affecté", note: "Éclairage" });
  await call(path, technician, { status: "Intervention" });
  await call(path, technician, {
    status: "À contrôler",
    note: "Lampadaire changé",
  });
  await call(path, province, { status: "Validé", note: "Contrôle effectué" });
  await call(path, citizen, { status: "Réouvert", note: "Toujours éteint" });
  await call(path, chief, { status: "En cours" });
  await call(path, chief, { status: "Affecté", note: "Reprise" });
  await call(path, technician, { status: "Intervention" });
  await call(path, technician, { status: "À contrôler", note: "Révisé" });
  await call(path, commune, { status: "Validé", note: "Terminé" });
  await call(path, citizen, { status: "Confirmé" });
  assert.equal((await getCase(citizen)).status, "Confirmé");
  const dashboard = await call("state", national);
  assert.deepEqual(dashboard.cases, []);
  assert.ok(dashboard.stats["06"].done > 0);
});
test("Catalogue des 9 démarches et calendrier des projets", async () => {
  const token = await login("salma");
  await call("cases", token, { ...item, kind: 15, topic: "Rénovation" }, 201);
  const boss = await login("agent");
  const project = {
    action: "publish",
    area: pilot,
    type: "Projet",
    budget: 30100,
    title: "Rénovation",
    owner: "Commune",
    note: "Nouvelle façade",
  };
  await call("board", boss, { ...project, due: "2027-02-31" }, 400);
  await call("board", boss, { ...project, due: "2027-02-23" });
  assert.ok(
    (await call("state", token)).board.some(
      (x) => x.owner === "Commune" && x.due === "2027-02-23",
    ),
  );
});
import { nearby, pointOf, coverage, at, distance } from "../planning.js";
import WebSocket from "ws";
import { once } from "node:events";
test("Reprise d’envoi, révision et messages internes", async () => {
  const token = await login("salma"),
    staff = await login("agent"),
    unrelated = await login("national");
  const req = {
    ...item,
    kind: 2,
    topic: "Nid-de-poule",
    area: pilot,
    request: "dedup-salma-12345",
  };
  const { id } = await call("cases", token, req, 201);
  assert.equal((await call("cases", token, req, 201)).id, id);
  await call("coordination/" + id, token, { note: "privé" }, 404);
  await call("coordination/" + id, unrelated, { note: "privé" }, 404);
  await call("coordination/" + id, staff, { note: "privé" });
  const read = async (t) =>
    (await call("state", t)).cases.find((x) => x.id === id);
  assert.equal((await read(staff)).internal[0].note, "privé");
  assert.equal((await read(token)).internal, undefined);
  await call("cases/" + id, staff, { status: "En cours", revision: 1 });
  await call(
    "cases/" + id,
    staff,
    { status: "Affecté", note: "test", revision: 1 },
    409,
  );
  assert.equal((await read(token)).status, "En cours");
});
test("Mise à jour WebSocket authentifiée sans contenu nominatif", async () => {
  const token = await login("salma"),
    staff = await login("agent");
  const ws = new WebSocket(
    "ws://127.0.0.1:" + server.address().port + "/api/live",
  );
  const msg = () => once(ws, "message", { signal: AbortSignal.timeout(4500) });
  try {
    await once(ws, "open");
    ws.send(staff);
    assert.equal(String((await msg())[0]), "refresh");
    const received = msg();
    await call("cases", token, item, 201);
    assert.equal(String((await received)[0]), "refresh");
  } finally {
    ws.terminate();
  }
});
test("Distances, regroupement et limites de capacité", () => {
  const a = {
      id: 1,
      kind: 2,
      topic: "Nid-de-poule",
      area: pilot,
      place: "31.62000, -8.00000",
    },
    b = { ...a, id: 2, place: "31.62030, -8.00000" };
  assert.equal(
    nearby(a, [a, b, { ...b, kind: 8 }, { ...b, place: "31.7, -8.0" }]).length,
    1,
  );
  assert.equal(pointOf("Rue du test"), null);
  assert.equal(pointOf("120, 99"), null);
  assert.ok(Math.abs(distance([0, 0], [0, 1]) - 111.195) < 0.01);
  const s = coverage(at(anchors[pilot]), 1, 1000, 25, places, anchors);
  assert.ok(s.population >= places[pilot].pop);
  assert.equal(s.cost, 40);
  assert.equal(coverage([0, 0], 1, 1000, 25, places, anchors).cost, null);
});
test("Abonnement distinct du soutien et identité masquée", async () => {
  const user = await login("salma"),
    staff = await login("agent");
  const publication = (await call("state", user)).board.find(
    (x) => x.type === "Projet" && !x.closed,
  );
  await call("board", user, { action: "follow", id: publication.id });
  const result = async (t) =>
    (await call("state", t)).board.find((x) => x.id === publication.id);
  const after = await result(user);
  assert.equal(after.following, true);
  assert.equal(after.count, publication.count);
  assert.equal((await result(staff)).followers, undefined);
  assert.equal((await result(staff)).following, false);
  await call("board", user, { action: "follow", id: publication.id });
  assert.equal((await result(user)).following, false);
});
