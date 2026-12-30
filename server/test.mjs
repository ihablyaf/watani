import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createApi } from "./api.mjs";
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
const item = { kind: 2, place: "Rue 12", details: "Lampe cassée" };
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
