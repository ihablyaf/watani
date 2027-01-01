import { communeAt } from "../src/geography.js";
import { casaCases, outsideCasa } from "../src/casablanca.js";
import { attachLive } from "./live.mjs";
import { initialBoard, changeBoard, visibleBoard } from "../civic.js";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import places from "../data/places.json" with { type: "json" };
import villages from "../data/villages.json" with { type: "json" };
import {
  nextSteps,
  scopes,
  pilot,
  demoAccounts,
  roles,
  summary,
  photoOK,
  canRead,
  checkNew,
  checkNote,
} from "../workflow.js";
import { fileURLToPath } from "node:url";

const random = () => randomBytes(24).toString("hex");
const clean = (value) => (typeof value === "string" ? value.trim() : "");
const reject = (res, message, status = 400) =>
  res.status(status).json({ message });
export function createApi(file = "watani.sqlite") {
  const app = express(),
    db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS coordination(id INTEGER PRIMARY KEY,cid INTEGER REFERENCES cases(id),actor INTEGER,note TEXT,at INTEGER);
    CREATE TABLE IF NOT EXISTS deliveries(uid INTEGER,request TEXT,cid INTEGER,PRIMARY KEY(uid,request));
    CREATE TABLE IF NOT EXISTS board(id INTEGER PRIMARY KEY,body TEXT);
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,role TEXT,salt TEXT,hash BLOB);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expiry INTEGER);
    CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users(id),kind INTEGER,place TEXT,details TEXT,slot TEXT,status TEXT);

    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,cid INTEGER REFERENCES cases(id),actor INTEGER,status TEXT,note TEXT,at INTEGER);
  `);
  for (const [table, column] of [
    ["cases", "topic"],
    ["cases", "priority"],
    ["cases", "photo"],
    ["events", "photo"],
    ["cases", "receipt"],
    ["cases", "area"],
    ["cases", "village"],
    ["users", "region"],
    ["users", "demo"],
    ["cases", "district"],
  ]) {
    if (
      !db
        .prepare("PRAGMA table_info(" + table + ")")
        .all()
        .some((x) => x.name === column)
    )
      db.exec("ALTER TABLE " + table + " ADD COLUMN " + column + " TEXT");
  }
  const broadcast = attachLive(app, db);
  function add(name, email, password, role) {
    const salt = random();
    db.prepare(
      "INSERT INTO users(name,email,role,salt,hash) VALUES(?,?,?,?,?)",
    ).run(name, email, role, salt, scryptSync(password, salt, 64));
  }
  // Keep old records and foreign keys intact. Only the eight demo accounts are enabled.
  transaction(() => {
    db.exec("CREATE TABLE IF NOT EXISTS demo_seed(name TEXT PRIMARY KEY)");
    const actors = {};
    for (const [role, address] of Object.entries(demoAccounts)) {
      const email = address + "@watani.test";
      let u = db.prepare("SELECT id,role FROM users WHERE email=?").get(email);
      if (!u) {
        const name =
          role === "citoyen"
            ? "Salma Amrani"
            : role === "agent"
              ? "Yassine Idrissi"
              : roles[role] + " · Casablanca";
        add(name, email, "Watani26!", role);
        u = db.prepare("SELECT id,role FROM users WHERE email=?").get(email);
      }
      if (u.role !== role) throw Error("Conflit de rôle pour " + email);
      db.prepare("UPDATE users SET region=?,demo='casa' WHERE id=?").run(
        scopes[role],
        u.id,
      );
      actors[role] = u.id;
    }
    db.exec(`UPDATE users SET demo='retired' WHERE role IN ('technicien','responsable')
    AND (email GLOB 'terrain[0-9][0-9]@watani.test' OR email GLOB 'region[0-9][0-9]@watani.test')
    AND demo IS NULL;
    DELETE FROM sessions WHERE uid IN (SELECT id FROM users WHERE demo='retired');`);
    if (
      db
        .prepare(
          "INSERT OR IGNORE INTO demo_seed(name) VALUES('casablanca-v1')",
        )
        .run().changes
    ) {
      for (const c of casaCases()) {
        const { lastInsertRowid: id } = db
          .prepare(
            "INSERT INTO cases(uid,kind,topic,place,details,area,status,priority,district,receipt) VALUES(?,?,?,?,?,?,?,?,?,?)",
          )
          .run(
            actors.citoyen,
            c.kind,
            c.topic,
            c.place,
            c.details,
            pilot,
            c.status,
            c.priority,
            c.district,
            random(),
          );
        for (const e of c.history)
          db.prepare(
            "INSERT INTO events(cid,actor,status,note,at) VALUES(?,?,?,?,?)",
          ).run(id, actors[e.role], e.status, e.note, e.at);
      }
    }
  });
  function record(cid, actor, status, note, photo = null) {
    db.prepare(
      "INSERT INTO events(cid,actor,status,note,at,photo) VALUES(?,?,?,?,?,?)",
    ).run(cid, actor, status, note, Date.now(), photo);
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
  app.use(express.json({ limit: "205kb" }));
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
      user.demo === "retired" ||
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
        "SELECT id,name,email,role,region,demo='casa' AS casaDemo FROM users JOIN sessions ON uid=id WHERE token=? AND expiry>?",
      )
      .get(req.token, Date.now());
    if (!req.user) return reject(res, "Reconnectez-vous pour continuer.", 401);
    req.user.casaDemo = !!req.user.casaDemo;
    next();
  });
  app.post("/api/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(req.token);
    broadcast();
    res.json({});
  });
  const board = () =>
    JSON.parse(
      db.prepare("SELECT body FROM board WHERE id=1").get()?.body || "null",
    ) || initialBoard();
  app.post("/api/board", (req, res) => {
    const data = board();
    const error = changeBoard(data, req.user, req.body, places);
    if (error) return reject(res, error);
    db.prepare("INSERT OR REPLACE INTO board VALUES(1,?)").run(
      JSON.stringify(data),
    );
    broadcast();
    res.json({ ok: true });
  });
  app.post("/api/verify", (req, res) => {
    const code = req.body?.code;
    if (typeof code !== "string" || !/^[a-f0-9]{48}$/.test(code))
      return reject(res, "Code invalide.");
    const item = db
      .prepare(
        "SELECT id,status FROM cases WHERE receipt=? AND (?=0 OR area=?)",
      )
      .get(code, Number(req.user.casaDemo), pilot);
    if (!item) return reject(res, "Reçu inconnu.", 404);
    res.json(item);
  });
  app.post("/api/coordination/:id", (req, res) => {
    const c = db.prepare("SELECT * FROM cases WHERE id=?").get(req.params.id);
    if (!c || req.user.role === "citoyen" || !canRead(req.user, c))
      return reject(res, "Dossier inaccessible.", 404);
    const note = clean(req.body?.note);
    if (!note || note.length > 600)
      return reject(res, "Message de 1 à 600 caractères requis.");
    db.prepare(
      "INSERT INTO coordination(cid,actor,note,at) VALUES(?,?,?,?)",
    ).run(c.id, req.user.id, note, Date.now());
    broadcast(c, null, true);
    res.json({ ok: true });
  });
  app.get("/api/state", (req, res) => {
    const user = req.user;
    if (user.role === "national") {
      const rows = db
        .prepare(
          "SELECT c.id,c.area,c.status,c.priority,max(e.at) at FROM cases c JOIN events e ON c.id=e.cid WHERE (?=0 OR c.area=?) GROUP BY c.id",
        )
        .all(Number(user.casaDemo), pilot);
      return res.json({
        user,
        cases: [],

        board: visibleBoard(board(), user),
        stats: summary(rows.map((c) => ({ ...c, history: [{ at: c.at }] }))),
      });
    }
    const cases = db
      .prepare(
        "SELECT c.*,u.name FROM cases c JOIN users u ON u.id=c.uid WHERE c.uid=? OR ?=1 OR (substr(c.area,1,length(?))=?) ORDER BY c.id DESC",
      )
      .all(user.id, Number(user.role === "agent"), user.region, user.region)
      .filter((c) => canRead(user, c));
    const history = db.prepare(
      "SELECT e.status,e.note,e.at,e.photo,u.role FROM events e JOIN users u ON e.actor=u.id WHERE cid=? ORDER BY e.id",
    );
    const internal = db.prepare(
      "SELECT e.note,e.at,u.role FROM coordination e JOIN users u ON u.id=e.actor WHERE cid=? ORDER BY e.id",
    );
    for (const c of cases) {
      if (user.role !== "citoyen") c.internal = internal.all(c.id);
      c.history = history.all(c.id);
      if (user.role !== "citoyen") delete c.receipt;
    }
    res.json({
      user,
      cases,

      board: visibleBoard(board(), user),
    });
  });
  app.post("/api/cases", (req, res) => {
    if (req.user.role !== "citoyen")
      return reject(res, "Réservé aux citoyens.", 403);
    const {
      kind,
      place,
      details,

      area = req.user.casaDemo ? pilot : null,
      village = null,
    } = req.body || {};
    const request = req.body?.request;
    if (request != null) {
      if (typeof request !== "string" || !/^[a-z0-9-]{12,90}$/i.test(request))
        return reject(res, "Identifiant de dépôt invalide.");
      const earlier = db
        .prepare("SELECT cid FROM deliveries WHERE uid=? AND request=?")
        .get(req.user.id, request);
      if (earlier) return res.status(201).json({ id: earlier.cid });
    }
    if (req.user.casaDemo && (area !== pilot || outsideCasa(place, communeAt)))
      return reject(res, "La démo est limitée à Casablanca.");
    const error = checkNew({ ...req.body, area }, places, villages);
    if (error) return reject(res, error);
    let id;
    transaction(() => {
      id = Number(
        db
          .prepare(
            "INSERT INTO cases(uid,kind,topic,place,details,area,village,status) VALUES(?,?,?,?,?,?,?,'Déposé')",
          )
          .run(
            req.user.id,
            kind,
            req.body.topic,
            clean(place),
            clean(details),

            area,
            village,
          ).lastInsertRowid,
      );
      db.prepare(
        "UPDATE cases SET receipt=?,priority=?,photo=? WHERE id=?",
      ).run(
        random(),
        req.body.priority || "Normale",
        req.body.photo || null,
        id,
      );
      if (request)
        db.prepare("INSERT INTO deliveries VALUES(?,?,?)").run(
          req.user.id,
          request,
          id,
        );
      record(id, req.user.id, "Déposé", "Demande enregistrée");
    });
    broadcast(db.prepare("SELECT * FROM cases WHERE id=?").get(id));
    res.status(201).json({ id });
  });
  app.patch("/api/cases/:id", (req, res) => {
    const c = db.prepare("SELECT * FROM cases WHERE id=?").get(req.params.id);
    if (!c || !canRead(req.user, c))
      return reject(res, "Dossier introuvable.", 404);
    if (
      req.body?.revision != null &&
      db.prepare("SELECT count(*) n FROM events WHERE cid=?").get(c.id).n !==
        req.body.revision
    )
      return reject(
        res,
        "Dossier modifié entre-temps. Relisez son historique.",
        409,
      );
    const { status, note = "" } = req.body || {};
    if (!nextSteps(req.user, c).includes(status))
      return reject(res, "Transition impossible. Actualisez le dossier.", 409);
    const photo = req.body?.photo;
    if (!photoOK(photo) || (photo && status !== "À contrôler"))
      return reject(res, "Justificatif invalide.");
    if (!checkNote(status, note))
      return reject(res, "Ajoutez une réponse de 3 à 800 caractères.");
    transaction(() => {
      db.prepare("UPDATE cases SET status=? WHERE id=?").run(status, c.id);
      record(
        c.id,
        req.user.id,
        status,
        clean(note) ||
          (status === "Confirmé" ? "Résolution confirmée" : "") ||
          (status === "Intervention"
            ? "Intervention démarrée"
            : "Examen du dossier"),
        photo,
      );
    });
    broadcast({ ...c, status }, c);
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
  createApi(process.env.WATANI_DB || "watani.sqlite").listen(
    4200,
    process.env.HOST_IP || "127.0.0.1",
    () => console.log("Watani • http://localhost:4200"),
  );
