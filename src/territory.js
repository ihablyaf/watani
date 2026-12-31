import { View, usePrefs } from "./settings";
import { deadline, roles } from "../workflow";
import { Attach, Proof } from "./evidence";
import React, { useState, useMemo } from "react";
import { ScrollView, TextInput, Platform } from "react-native";
import { useApp } from "./session";
import {
  T,
  I,
  Tap,
  Btn,
  Heading,
  Field,
  card,
  row,
  green,
  grey,
  gold,
} from "./ui";
import { api } from "./client";
import places from "../data/places.json";
import villages from "../data/villages.json";
import access from "../data/access.json";
import anchors from "../data/anchors.json";
import { initialBoard } from "../civic";
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const demo = initialBoard();
const sectors = ["Route goudronnée", "École primaire", "Centre de santé"];
export function Chips({ items, current, choose }) {
  return (
    <ScrollView
      style={{ flexGrow: 0, flexShrink: 0 }}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 7, paddingVertical: 2 }}
    >
      {items.map((k) => (
        <Tap
          key={k}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 24,
            backgroundColor: k === current ? green : "#e4eeea",
          }}
          on={() => choose(k)}
        >
          <T b size={13} color={k === current ? "white" : green}>
            {k}
          </T>
        </Tap>
      ))}
    </ScrollView>
  );
}
export function Weather({ area }) {
  const [result, update] = useState("");
  const load = async () => {
    const [x, y] = anchors[area] || anchors[area.slice(0, 6)];
    update("Consultation…");
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), 8500);
    try {
      const url =
        "https://api.open-meteo.com/v1/forecast?latitude=" +
        (37 - y / 1e5).toFixed(2) +
        "&longitude=" +
        (x / 87000 - 18).toFixed(2) +
        "&current=temperature_2m,wind_speed_10m,precipitation&timezone=auto";
      const r = await fetch(url, { signal: ctrl.signal });
      const { current: c } = await r.json();
      if (!c) throw Error();
      update(
        c.temperature_2m +
          " °C  ·  Vent " +
          c.wind_speed_10m +
          " km/h  ·  " +
          c.precipitation +
          " mm\nOpen-Meteo · " +
          c.time.replace("T", " "),
      );
    } catch {
      update("Météo indisponible. Vérifiez votre connexion.");
    } finally {
      clearTimeout(timer);
    }
  };
  return (
    <View style={{ gap: 7 }}>
      <Btn light title="Météo de la commune" icon="cloud" on={load} />
      <T size={12} color={grey}>
        {result ||
          "Envoie un point de référence de la commune à Open-Meteo, sans votre position GPS."}
      </T>
    </View>
  );
}
export function Rural({ params, open }) {
  const area = params.area || "";
  const [metric, setMetric] = useState(sectors[2]),
    [radius, change] = useState("5"),
    [saving, gain] = useState("2");
  const col = sectors.indexOf(metric) + 1;
  const rows = useMemo(
    () =>
      Object.entries(villages)
        .filter(([k]) => k.startsWith(area))
        .flatMap(([k, values]) =>
          values.map(([name, f, id]) => ({
            name,
            f,
            id,
            k,
            n: access[id][0],
            distance: access[id][col],
          })),
        )
        .filter((r) => Number.isFinite(r.distance))
        .sort((a, b) => b.distance - a.distance),
    [area, col],
  );
  const limit = Number(radius.replace(",", ".")),
    improvement = Number(saving.replace(",", "."));
  const ok =
    !!radius.trim() &&
    !!saving.trim() &&
    Number.isFinite(limit + improvement) &&
    limit >= 0 &&
    improvement >= 0;
  const far = rows.filter((r) => r.distance > limit),
    reached = far.filter((r) => r.distance - improvement <= limit);
  return (
    <>
      <Heading title="Accès aux services" />
      <T color={grey}>
        {places[area]?.name || "Maroc"} · {fmt(rows.length)} douars avec
        distance renseignée
      </T>
      <Chips items={sectors} current={metric} choose={setMetric} />
      <View style={card}>
        <T b size={18}>
          Simuler un rapprochement
        </T>
        <Field title="Distance cible (km)" value={radius} on={change} />
        <Field
          title="Réduction supposée partout (km)"
          value={saving}
          on={gain}
        />
        {ok ? (
          <>
            <T b size={24} color={green}>
              {fmt(reached.length)} sur {fmt(far.length)} douars
            </T>
            <T>
              passeraient sous le seuil ou l’atteindraient, soit{" "}
              {fmt(reached.reduce((t, r) => t + r.n, 0))} habitants dans ces
              douars.
            </T>
          </>
        ) : (
          <T>Indiquez deux distances positives.</T>
        )}
        <T color={grey} size={13}>
          Hypothèse uniforme appliquée aux distances moyennes du RGPH 2024.
          Cette estimation ne calcule ni itinéraire ni effet réel d’un chantier.
        </T>
      </View>
      {ok && <Compare far={far} limit={limit} improvement={improvement} />}
      <Heading title="Les plus éloignés" />
      {rows.length === 0 && <T>Aucune mesure publiée pour ce territoire.</T>}
      {rows.slice(0, 12).map((r) => (
        <Tap
          key={r.id}
          style={{ ...card, ...row, padding: 14 }}
          on={() => open("Carte", { area: r.k, village: r.id })}
        >
          <View style={{ flex: 1 }}>
            <T b>{r.name}</T>
            <T color={grey} size={13}>
              {places[r.k].name} · {r.f}
            </T>
          </View>
          <T color={green} b>
            {r.distance} km
          </T>
          <I n="chevron-right" />
        </Tap>
      ))}
    </>
  );
}
export function Board({ params, open }) {
  const { board = demo, user, token, run, refresh, busy } = useApp();
  const scope = params.area || "";
  const [photo, image] = useState(null);
  const [type, kind] = useState(params.type || "Projet"),
    [active, select] = useState(null),
    [title, name] = useState(""),
    [owner, assign] = useState(""),
    [due, schedule] = useState(""),
    [budget, cost] = useState(""),
    [note, write] = useState(""),
    [spent, pay] = useState(""),
    [progress, advance] = useState(""),
    [msg, tell] = useState("");
  const rows = board.filter((x) => x.type === type && x.area.startsWith(scope));
  const canEdit = (k) =>
    user?.role === "agent" ||
    (user?.role === "responsable" && k.startsWith(user.region + "."));
  const send = (action, id) =>
    run(async () => {
      await api("board", token.current, {
        action,
        photo: action === "update" || action === "publish" ? photo : null,
        id,
        type,
        title,
        area: scope,
        budget: Number(budget),
        owner,
        due,
        note,
        spent: Number(spent),
        progress: Number(progress),
      });
      await refresh();
      write("");
      image(null);
      name("");
      cost("");
      assign("");
      schedule("");
      select(null);
      tell(
        action === "follow"
          ? "Abonnement mis à jour."
          : action === "support"
            ? "Participation mise à jour."
            : "Publication enregistrée.",
      );
    });
  const project = type === "Projet";
  const total = rows.reduce((sum, x) => sum + x.budget, 0);
  return (
    <>
      <Heading
        title={places[scope]?.name || "Vie locale"}
        action={user ? "Actualiser" : null}
        on={user ? () => run(refresh) : null}
      />
      <Chips
        items={["Projet", "Avis"]}
        current={type}
        choose={(x) => {
          kind(x);
          image(null);
          select(null);
          tell("");
          write("");
        }}
      />
      <T color={grey}>
        Simulation universitaire · montants et avis fictifs. Ce canal ne reçoit
        aucune urgence.
      </T>
      {project && (
        <View style={{ ...card, backgroundColor: "#074d43" }}>
          <T b color={gold}>
            {rows.length} PROJETS · BUDGET CUMULÉ
          </T>
          <T size={27} b color="white">
            {fmt(total)} MAD
          </T>
          <T color="white">
            {fmt(rows.reduce((s, r) => s + r.spent, 0))} MAD engagés
          </T>
        </View>
      )}
      {!!msg && (
        <T b color={green}>
          {msg}
        </T>
      )}
      {scope.length > 6 && canEdit(scope) ? (
        <Btn
          title={project ? "Publier un projet" : "Diffuser un avis local"}
          icon="plus"
          on={() => {
            select("new");
            write("");
          }}
        />
      ) : (
        <Btn
          title="Choisir une commune"
          light
          icon="map"
          on={() => open("Carte")}
        />
      )}
      {active === "new" && (
        <View style={card}>
          <Field title="Titre" value={title} on={name} />
          {project && (
            <>
              <Field title="Budget prévu (MAD)" value={budget} on={cost} />
              <Field title="Organisme pilote" value={owner} on={assign} />
              <Field
                title="Livraison prévue (AAAA-MM-JJ)"
                value={due}
                on={schedule}
              />
            </>
          )}
          <Field multi title="Description" value={note} on={write} />
          {project && <Attach photo={photo} set={image} />}
          <Btn title="Publier" on={() => send("publish")} disabled={busy} />
          <Btn light title="Annuler" on={() => select(null)} />
        </View>
      )}
      {!rows.length && (
        <T color={grey}>Aucune publication pour ce territoire.</T>
      )}
      {rows.map((x) => (
        <View key={x.id} style={card}>
          <Tap style={row} on={() => open("Carte", { area: x.area })}>
            <I n="map-pin" s={16} />
            <T color={green} b>
              {places[x.area].name}
            </T>
          </Tap>
          <T b size={19}>
            {x.title}
          </T>
          {project && (
            <>
              <View
                style={{
                  backgroundColor: "#e3ede8",
                  borderRadius: 8,
                  height: 9,
                }}
              >
                <View
                  style={{
                    height: 9,
                    width: x.progress + "%",
                    backgroundColor: green,
                    borderRadius: 8,
                  }}
                />
              </View>
              <T>
                {x.progress} % réalisés · {fmt(x.spent)} / {fmt(x.budget)} MAD
              </T>
            </>
          )}
          {project && (
            <T color={grey}>
              {x.owner || "Commune pilote"} ·{" "}
              {x.due
                ? "Livraison " +
                  x.due +
                  (!x.closed && Date.now() > Date.parse(x.due) + 86400000
                    ? " · Échéance dépassée"
                    : "")
                : "Calendrier à préciser"}
            </T>
          )}
          {x.events.map((e, i) => (
            <View key={i}>
              <T>{e.note}</T>
              <Proof photo={e.photo} />
              <T size={12} color={grey}>
                {new Date(e.at).toLocaleDateString("fr-FR")} · {e.role}
                {e.progress != null ? " · " + e.progress + " %" : ""}
              </T>
            </View>
          ))}
          <T color={grey}>
            {x.closed ? "Clôturé · " : ""}
            {x.count || 0} {project ? "soutien(s)" : "volontaire(s)"}
          </T>
          {project && user?.role === "citoyen" && (
            <Btn
              light
              icon="bell"
              title={x.following ? "Ne plus suivre" : "Suivre le chantier"}
              on={() => send("follow", x.id)}
            />
          )}
          {!x.closed && user?.role === "citoyen" && (
            <Btn
              disabled={busy}
              title={
                x.voted
                  ? "Retirer ma participation"
                  : project
                    ? "Soutenir ce projet"
                    : "Me porter volontaire"
              }
              light={x.voted}
              on={() => send("support", x.id)}
            />
          )}
          {!user && (
            <Btn
              light
              title="Se connecter pour participer"
              on={() => open("Connexion")}
            />
          )}
          {!x.closed &&
            canEdit(x.area) &&
            (active === x.id ? (
              <>
                {project && <Attach photo={photo} set={image} />}
                <Field title="Message public" value={note} on={write} />
                {project && (
                  <>
                    <Field
                      title="Avancement (%)"
                      value={progress}
                      on={advance}
                    />
                    <Field
                      title="Dépenses cumulées (MAD)"
                      value={spent}
                      on={pay}
                    />
                  </>
                )}
                <Btn
                  title={project ? "Enregistrer" : "Clôturer l’avis"}
                  on={() => send(project ? "update" : "close", x.id)}
                />
              </>
            ) : (
              <Btn
                light
                title={project ? "Mettre à jour" : "Clôturer"}
                on={() => {
                  image(null);
                  select(x.id);
                  write("");
                  pay(String(x.spent));
                  advance(String(x.progress));
                }}
              />
            ))}
        </View>
      ))}
    </>
  );
}
export function Operations({ open }) {
  const { cases, user, run, refresh, stats } = useApp();
  if (!user || user.role === "citoyen")
    return <T>Accès réservé aux équipes.</T>;
  if (user.role === "national")
    return (
      <>
        <Heading
          title="Vue nationale"
          action="Actualiser"
          on={() => run(refresh)}
        />
        <T color={grey}>
          Indicateurs agrégés sans accès aux dossiers individuels.
        </T>
        {Object.keys(places)
          .filter((k) => k.length === 2)
          .sort()
          .concat(stats?.Autres ? ["Autres"] : [])
          .map((k) => {
            const s = stats?.[k] || { count: 0, late: 0, done: 0 };
            return (
              <View key={k} style={card}>
                <T b>{places[k]?.name || "Sans territoire"}</T>
                <T>
                  {s.count} dépôts · {s.done} résolus · {s.late} hors délai
                </T>
                <View
                  style={{
                    height: 6,
                    borderRadius: 5,
                    backgroundColor: "#e2ede5",
                  }}
                >
                  <View
                    style={{
                      height: 6,
                      borderRadius: 5,
                      backgroundColor: green,
                      width: (100 * s.done) / (s.count || 1) + "%",
                    }}
                  />
                </View>
              </View>
            );
          })}
      </>
    );
  const current = cases.filter(
      (c) => !["Validé", "Refusé", "Confirmé"].includes(c.status),
    ),
    late = current.filter((c) => deadline(c).late);
  const areas = [
    ...new Set(cases.map((c) => c.area?.slice(0, 2)).filter(Boolean)),
  ];
  return (
    <>
      <Heading title="Pilotage" action="Actualiser" on={() => run(refresh)} />
      <T color={grey}>
        {roles[user.role]} ·{" "}
        {places[user.region]?.name || "Coordination nationale"} · Données de
        votre périmètre
      </T>
      <View style={card}>
        <T b size={25}>
          {current.length} ouverts · {cases.length - current.length} clos
        </T>
        <T>
          Revue automatique après 12 h en priorité haute ou 48 h en priorité
          normale.
        </T>
        {late.length === 0 && (
          <T color={green}>Aucun dossier en attente prolongée.</T>
        )}
        {late.map((c) => (
          <Btn
            key={c.id}
            light
            title={"Relire le dossier " + c.id}
            on={() => open("Dossier", { id: c.id })}
          />
        ))}
      </View>
      <Heading title="Répartition par état" />
      {[...new Set(cases.map((c) => c.status))].map((s) => {
        const n = cases.filter((c) => c.status === s).length;
        return (
          <Tap
            key={s}
            style={{ gap: 6 }}
            on={() => open("Suivi", { filter: s })}
          >
            <View style={{ ...row, justifyContent: "space-between" }}>
              <T b>{s}</T>
              <T>{n}</T>
            </View>
            <View
              style={{ backgroundColor: "#deebe6", height: 8, borderRadius: 8 }}
            >
              <View
                style={{
                  width: (100 * n) / cases.length + "%",
                  height: 8,
                  borderRadius: 8,
                  backgroundColor: green,
                }}
              />
            </View>
          </Tap>
        );
      })}
      {areas.map((k) => (
        <Btn
          key={k}
          light
          title={
            places[k].name +
            " · " +
            cases.filter((c) => c.area?.startsWith(k)).length
          }
          on={() => open("Suivi", { area: k })}
        />
      ))}
      <Btn title="Voir les dossiers" on={() => open("Suivi")} />
    </>
  );
}

function Compare({ far, limit, improvement: a }) {
  const [b, edit] = useState("4"),
    [aCost, cost] = useState("1500000"),
    [bCost, cost2] = useState("3000000");

  const reduction = Number(b.replace(",", ".")),
    valid =
      b.trim() &&
      Number.isFinite(reduction) &&
      reduction >= 0 &&
      [aCost, bCost].every(
        (s) => Number.isSafeInteger(Number(s)) && Number(s) > 0,
      );
  const measures = [a, reduction].map((v, i) => {
    const reached = far.filter((r) => r.distance - v <= limit);
    const n = reached.reduce((t, r) => t + r.n, 0);
    return { v, n, cost: Number(i ? bCost : aCost), count: reached.length };
  });
  return (
    <View style={card}>
      <T b size={20}>
        Comparer deux investissements
      </T>
      <T color={grey}>
        Le scénario A reprend la réduction de distance ci-dessus. Les budgets
        sont fictifs.
      </T>
      <Field title="Budget A en MAD" value={aCost} on={cost} />
      <Field title="Réduction B (km)" value={b} on={edit} />
      <Field title="Budget B en MAD" value={bCost} on={cost2} />
      {valid ? (
        measures.map((m, i) => (
          <View key={i} style={{ gap: 6 }}>
            <T b>
              {i ? "B" : "A"} · {m.v} km · {m.count} douars
            </T>
            <View
              style={{
                backgroundColor: "#e1ede8",
                borderRadius: 8,
                height: 10,
              }}
            >
              <View
                style={{
                  width:
                    (100 * m.n) / Math.max(1, ...measures.map((x) => x.n)) +
                    "%",
                  height: 10,
                  borderRadius: 8,
                  backgroundColor: i ? "#bd8627" : green,
                }}
              />
            </View>
            <T>
              {m.n.toLocaleString("fr-FR")} habitants ·{" "}
              {m.n
                ? (m.cost / m.n).toFixed(2) + " MAD par habitant"
                : "ratio indisponible"}
            </T>
          </View>
        ))
      ) : (
        <T>
          Utilisez des budgets entiers positifs et une distance positive ou
          nulle.
        </T>
      )}
      <T size={12} color={grey}>
        Ratio indicatif par habitant des douars qui atteindraient le seuil. Les
        habitants de deux scénarios peuvent se recouper.
      </T>
    </View>
  );
}
