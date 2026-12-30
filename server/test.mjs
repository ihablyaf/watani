import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createApi } from "./api.mjs";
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
const item = { kind: 3, place: "Rue 12", details: "Lampe cassée" };
test("Accès anonyme et identifiants invalides", async () => {
  await call("state", "", undefined, 401);
  await call(
    "login",
    "",
    { email: "agent@watani.test", password: "wrong-pass" },
    401,
  );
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
test("Créneau unique et libération après refus", async () => {
  const a = await login("salma"),
    staff = await login("agent");
  const slot = (await call("state", a)).slots[0],
    booking = { ...item, kind: 6, slot };
  const { id } = await call("cases", a, booking, 201);
  await call("cases", a, booking, 409);
  await call("cases/" + id, staff, { status: "En cours" });
  await call("cases/" + id, staff, { status: "Refusé", note: "Fermeture" });
  assert.ok((await call("state", a)).slots.includes(slot));
});
test("Validation et révocation de la session", async () => {
  const a = await login("salma");
  await call("cases", a, { ...item, kind: 12 }, 400);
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
    m = await login("terrain07"),
    other = await login("terrain12");
  const issue = {
    kind: 2,
    place: "Bab Doukkala",
    details: "Lampe en panne",
    area: "07.351.01.0",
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
  assert.equal((await call("state", m)).cases.length, 0);
  const c = (await call("state", citizen)).cases[0];
  assert.equal(c.history.length, 9);
  assert.equal(c.status, "Validé");
});
