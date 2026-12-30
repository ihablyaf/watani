import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import services from "../services.json" with { type: "json" };
import { fileURLToPath } from "node:url";

const random = () => randomBytes(24).toString("hex");
const clean = (value) => (typeof value === "string" ? value.trim() : "");
const reject = (res, message, status = 400) =>
  res.status(status).json({ message });
export function createApi(file = "watani.sqlite") {
  const app = express(),
    db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,role TEXT,salt TEXT,hash BLOB);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expiry INTEGER);
    CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users(id),kind INTEGER,place TEXT,details TEXT,slot TEXT,status TEXT);
    CREATE UNIQUE INDEX IF NOT EXISTS booking ON cases(slot) WHERE slot IS NOT NULL AND status!='Refusé';
    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,cid INTEGER REFERENCES cases(id),actor INTEGER,status TEXT,note TEXT,at INTEGER);
  `);
  function add(name, email, password, role) {
    const salt = random();
    db.prepare(
      "INSERT INTO users(name,email,role,salt,hash) VALUES(?,?,?,?,?)",
    ).run(name, email, role, salt, scryptSync(password, salt, 64));
  }
  if (!db.prepare("SELECT id FROM users").get()) {
    add("Salma Amrani", "salma@watani.test", "Watani26!", "citoyen");
    add("Yassine Idrissi", "agent@watani.test", "Watani26!", "agent");
  }
  function record(cid, actor, status, note) {
    db.prepare(
      "INSERT INTO events(cid,actor,status,note,at) VALUES(?,?,?,?,?)",
    ).run(cid, actor, status, note, Date.now());
  }
  function transaction(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      fn();
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  app.use(express.json({ limit: "12kb" }));
  app.post("/api/login", (req, res) => {
    const { name, email, password } = req.body || {};
    const address = clean(email).toLowerCase();
    if (
      !/^\S+@\S+\.\S+$/.test(address) ||
      address.length > 120 ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      return reject(
        res,
        "Vérifiez votre e-mail et votre mot de passe (8 à 128 caractères).",
      );
    if (name !== undefined) {
      if (clean(name).length < 2 || clean(name).length > 60)
        return reject(res, "Indiquez un nom de 2 à 60 caractères.");
      if (db.prepare("SELECT id FROM users WHERE email=?").get(address))
        return reject(res, "Cette adresse existe déjà.", 409);
      add(clean(name), address, password, "citoyen");
    }
    const user = db.prepare("SELECT * FROM users WHERE email=?").get(address);
    if (
      !user ||
      !timingSafeEqual(user.hash, scryptSync(password, user.salt, 64))
    )
      return reject(res, "Identifiants incorrects.", 401);
    const token = random();
    db.prepare("DELETE FROM sessions WHERE expiry<=?").run(Date.now());
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      token,
      user.id,
      Date.now() + 86400000,
    );
    res.json({ token });
  });
  app.use("/api", (req, res, next) => {
    req.token = req.get("Authorization")?.split(" ")[1] || "";
    req.user = db
      .prepare(
        "SELECT id,name,email,role FROM users JOIN sessions ON uid=id WHERE token=? AND expiry>?",
      )
      .get(req.token, Date.now());
    if (!req.user) return reject(res, "Reconnectez-vous pour continuer.", 401);
    next();
  });
  app.post("/api/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(req.token);
    res.json({});
  });
  function slots() {
    const occupied = new Set(
      db
        .prepare(
          "SELECT slot FROM cases WHERE slot IS NOT NULL AND status!='Refusé'",
        )
        .all()
        .map((x) => x.slot),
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
  app.get("/api/state", (req, res) => {
    const user = req.user;
    const cases = db
      .prepare(
        "SELECT c.*,u.name FROM cases c JOIN users u ON u.id=c.uid WHERE c.uid=? OR ?=1 ORDER BY c.id DESC",
      )
      .all(user.id, Number(user.role === "agent"));
    const history = db.prepare(
      "SELECT status,note,at FROM events WHERE cid=? ORDER BY id",
    );
    for (const c of cases) c.history = history.all(c.id);
    res.json({ user, cases, slots: slots() });
  });
  app.post("/api/cases", (req, res) => {
    if (req.user.role !== "citoyen")
      return reject(res, "Réservé aux citoyens.", 403);
    const { kind, place, details, slot } = req.body || {};
    if (
      !Number.isInteger(kind) ||
      !services[kind] ||
      clean(place).length < 2 ||
      clean(place).length > 120 ||
      clean(details).length < 5 ||
      clean(details).length > 800
    )
      return reject(
        res,
        "Renseignez les deux champs, dont une description de 5 à 800 caractères.",
      );
    if (kind === 6 && !slots().includes(slot))
      return reject(
        res,
        "Créneau indisponible. Actualisez et choisissez une autre heure.",
        409,
      );
    let id;
    transaction(() => {
      id = Number(
        db
          .prepare(
            "INSERT INTO cases(uid,kind,place,details,slot,status) VALUES(?,?,?,?,?,'Déposé')",
          )
          .run(
            req.user.id,
            kind,
            clean(place),
            clean(details),
            kind === 6 ? slot : null,
          ).lastInsertRowid,
      );
      record(id, req.user.id, "Déposé", "Demande enregistrée");
    });
    res.status(201).json({ id });
  });
  app.patch("/api/cases/:id", (req, res) => {
    const c = db.prepare("SELECT * FROM cases WHERE id=?").get(req.params.id);
    const agent = req.user.role === "agent";
    if (!c || (!agent && c.uid !== req.user.id))
      return reject(res, "Dossier introuvable.", 404);
    const { status, note } = req.body || {};
    const rules = agent
      ? {
          Déposé: ["En cours"],
          "En cours": ["Validé", "Refusé", "À compléter"],
        }
      : { "À compléter": ["Déposé"] };
    if (!rules[c.status]?.includes(status))
      return reject(res, "Transition impossible. Actualisez le dossier.", 409);
    if (
      clean(note).length > 800 ||
      (status !== "En cours" && clean(note).length < 3)
    )
      return reject(res, "Ajoutez une réponse de 3 à 800 caractères.");
    transaction(() => {
      db.prepare("UPDATE cases SET status=? WHERE id=?").run(status, c.id);
      record(c.id, req.user.id, status, clean(note) || "Examen du dossier");
    });
    res.json({ id: c.id });
  });
  app.use(express.static("dist"));
  app.use((err, req, res, next) =>
    reject(
      res,
      err.status ? "Contenu invalide." : "Erreur du serveur.",
      err.status || 500,
    ),
  );
  return app;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  createApi().listen(4200, process.env.HOST_IP || "127.0.0.1", () =>
    console.log("Watani • http://localhost:4200"),
  );
