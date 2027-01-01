import { casa } from "./casablanca";
import React, { useState } from "react";
import { Linking } from "react-native";
import { View } from "./settings";
import {
  T,
  Btn,
  I,
  Tap,
  Field,
  card,
  row,
  green,
  grey,
  gold,
  Heading,
} from "./ui";
import { useApp, refNo } from "./session";
import { roles, deadline, summary } from "../workflow";
import places from "../data/places.json";
import services from "./services";
import { api } from "./client";
import { pointOf, nearby } from "../planning";
const fmt = (x) => Number(x).toLocaleString("fr-FR");
export function Connection() {
  const { user, link, outbox, run, discard } = useApp();
  if (!user || user.local) return null;
  const connectionLabel = outbox.some((x) => !x.conflict)
    ? "Envoi en attente"
    : outbox.length
      ? "Action à revoir"
      : link;
  return (
    <View style={{ gap: 9 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <T color={grey} size={13}>
          Synchronisation des dossiers
        </T>
        <T
          color={connectionLabel === "En direct" ? green : "#98551c"}
          b
          size={13}
        >
          ● {connectionLabel}
        </T>
      </View>
      {outbox.map((x) => (
        <View style={card} key={x.id}>
          <T b>
            {x.path === "cases" ? "Dépôt" : refNo(x.path.split("/")[1])} ·{" "}
            {x.conflict ? "À revoir" : "En attente du réseau"}
          </T>
          <T>{x.body.details || x.body.note || x.body.status}</T>
          <T color={grey}>
            {x.conflict || "Nouvelle tentative à la reconnexion."}
          </T>
          <Btn
            light
            title="Retirer de la file locale"
            on={() => run(() => discard(x.id))}
          />
        </View>
      ))}
    </View>
  );
}
export function StaffNotes({ c, open }) {
  const { user, token, run, refresh, cases } = useApp(),
    [text, edit] = useState("");
  const matches = nearby(c, cases);
  if (user.role === "citoyen") return null;
  return (
    <View style={card}>
      <Heading title="Coordination interne" />
      <T color={grey} size={13}>
        Messages des équipes habilitées. Le citoyen voit seulement le suivi
        public.
      </T>
      {matches.length > 0 && <T b>Signalements similaires à vérifier</T>}
      {matches.slice(0, 3).map((x) => (
        <Btn
          light
          key={x.id}
          title={refNo(x.id) + " · " + x.status}
          on={() => open("Dossier", { id: x.id })}
        />
      ))}
      {(c.internal || []).map((n, i) => (
        <View key={i} style={{ gap: 4 }}>
          <T b size={13} color={green}>
            {roles[n.role]} · {new Date(n.at).toLocaleString("fr-FR")}
          </T>
          <T>{n.note}</T>
        </View>
      ))}
      <Field title="Note aux équipes" value={text} on={edit} />
      <Btn
        light
        title="Envoyer en interne"
        icon="send"
        on={() =>
          run(async () => {
            await api("coordination/" + c.id, token.current, { note: text });
            edit("");
            await refresh();
          })
        }
      />
    </View>
  );
}
export function Dispatch({ open, small }) {
  const { user, cases, stats, board = [], run, refresh } = useApp();
  const [lateOnly, review] = useState(false);
  const [sector, choose] = useState(null);
  const tech = user.role === "technicien",
    national = user.role === "national";
  const active = cases
    .filter((c) => deadline(c).open)
    .sort((a, b) => deadline(a).due - deadline(b).due);
  const regional = Object.entries(stats || summary(cases)).sort(
    (a, b) => b[1].count - a[1].count,
  );
  const sums = regional.reduce(
    (a, [, v]) => [a[0] + v.count, a[1] + v.done, a[2] + v.late],
    [0, 0, 0],
  );
  const projects = board.filter(
    (x) =>
      x.type === "Projet" && (!user.region || x.area.startsWith(user.region)),
  );
  const rows = active.filter(
    (c) =>
      (!lateOnly || deadline(c).late) && (sector == null || c.kind === sector),
  );
  const selected = rows[0],
    pin = pointOf(selected?.place);
  return (
    <>
      <View
        style={{
          ...card,
          backgroundColor: "#07483f",
          borderWidth: 0,
          padding: small ? 19 : 28,
        }}
      >
        <T color={gold} b size={12} style={{ letterSpacing: 1.2 }}>
          {tech ? "ÉQUIPE TERRAIN" : roles[user.role].toUpperCase()} / EXERCICE
        </T>
        <T b color="white" size={small ? 26 : 36}>
          {tech
            ? "Mes interventions"
            : user.casaDemo
              ? "Casablanca"
              : places[user.region]?.name || "Pilotage national"}
        </T>
        <View style={{ ...row, alignItems: "flex-start" }}>
          {(tech
            ? [
                [
                  "À démarrer",
                  active.filter((c) => c.status === "Affecté").length,
                ],
                [
                  "En cours",
                  active.filter((c) => c.status === "Intervention").length,
                ],
                [
                  "À contrôler",
                  active.filter((c) => c.status === "À contrôler").length,
                ],
              ]
            : [
                ["Dépôts", sums[0]],
                ["Résolus", sums[1]],
                ["Hors délai", sums[2]],
              ]
          ).map(([t, n]) => (
            <View key={t} style={{ flex: 1, gap: 3 }}>
              <T b size={29} color="white">
                {fmt(n)}
              </T>
              <T size={13} color="#cce6dd">
                {t}
              </T>
            </View>
          ))}
        </View>
        <View style={{ ...row, flexWrap: "wrap" }}>
          <Btn
            accent
            title={
              national
                ? "Par région"
                : tech
                  ? "Mes missions"
                  : "Traiter les dossiers"
            }
            on={() => open(national ? "Pilotage" : "Suivi")}
          />
          <Btn
            light
            icon="map"
            title="Carte"
            on={() =>
              open("Carte", {
                area: user.casaDemo ? casa : user.region || "",
                activity: !national,
              })
            }
          />
        </View>
      </View>
      <Connection />
      {!national && (sums[2] > 0 || lateOnly) && (
        <Btn
          light
          icon="alert-circle"
          title={
            lateOnly
              ? "Revenir à tous les dossiers"
              : "Revue des retards · " + sums[2]
          }
          on={() => {
            choose(null);
            review(!lateOnly);
          }}
        />
      )}
      <View
        style={{
          flexDirection: small ? "column" : "row",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        <View style={{ gap: 14, ...(!small ? { flex: 1.55 } : {}) }}>
          <Heading
            title={
              national
                ? "Vue régionale"
                : tech
                  ? "Tournée du jour"
                  : "File de traitement"
            }
            action="Actualiser"
            on={() => run(refresh)}
          />
          {national ? (
            <View style={card}>
              <T color={grey}>Agrégats du suivi · aucune fiche nominative.</T>
              {Object.keys(places)
                .filter((k) => k.length === 2 && (!user.casaDemo || k === "06"))
                .sort()
                .map((k) => {
                  const d = stats?.[k] || { count: 0, done: 0, late: 0 };
                  return (
                    <Tap
                      key={k}
                      on={() =>
                        open("Carte", { area: user.casaDemo ? casa : k })
                      }
                      style={{ gap: 6 }}
                    >
                      <View style={row}>
                        <T b style={{ flex: 1 }}>
                          {places[k].name}
                        </T>
                        <T>
                          {d.done} / {d.count} résolus
                        </T>
                      </View>
                      <View
                        style={{
                          height: 7,
                          borderRadius: 6,
                          backgroundColor: "#deefe5",
                        }}
                      >
                        <View
                          style={{
                            height: 7,
                            borderRadius: 6,
                            backgroundColor: green,
                            width: (d.done * 100) / (d.count || 1) + "%",
                          }}
                        />
                      </View>
                    </Tap>
                  );
                })}
            </View>
          ) : (
            <>
              <View style={{ ...row, flexWrap: "wrap" }}>
                {[null, ...new Set(active.map((c) => c.kind))].map((k) => (
                  <Btn
                    light={sector !== k}
                    key={String(k)}
                    title={k === null ? "Tous" : services[k][0]}
                    on={() => choose(k)}
                  />
                ))}
              </View>
              {!rows.length && (
                <View style={card}>
                  <T b>File à jour</T>
                  <T color={grey}>
                    Aucune intervention en attente dans cette sélection.
                  </T>
                </View>
              )}
              {tech && selected && pin && (
                <Btn
                  title="Itinéraire vers la première mission"
                  icon="navigation"
                  on={() =>
                    run(() =>
                      Linking.openURL(
                        "https://www.google.com/maps/dir/?api=1&destination=" +
                          pin[1] +
                          "," +
                          pin[0],
                      ),
                    )
                  }
                />
              )}
              {rows.slice(0, 12).map((c) => (
                <Tap
                  key={c.id}
                  style={{
                    ...card,
                    gap: 8,
                    borderLeftWidth: 4,
                    borderLeftColor: deadline(c).late
                      ? "#c34822"
                      : c.priority === "Prioritaire"
                        ? "#d49d42"
                        : green,
                  }}
                  on={() => open("Dossier", { id: c.id })}
                >
                  <View style={row}>
                    <T b style={{ flex: 1 }} size={17}>
                      {services[c.kind][2]}
                    </T>
                    <I n="arrow-up-right" />
                  </View>
                  <T color={grey}>
                    {refNo(c.id)} ·{" "}
                    {c.district || places[c.area]?.name || c.place} · {c.status}
                  </T>
                  <T color={deadline(c).late ? "#99401c" : green} b size={13}>
                    {deadline(c).late ? "Revue prioritaire" : "Suivi prévu"} ·{" "}
                    {new Date(deadline(c).due).toLocaleString("fr-FR")}
                  </T>
                </Tap>
              ))}
              {rows.length > 12 && (
                <Btn title="Voir toute la liste" on={() => open("Suivi")} />
              )}
            </>
          )}
        </View>
        <View style={{ gap: 14, ...(!small ? { flex: 1 } : {}) }}>
          <Heading title={tech ? "Outils terrain" : "Planification"} />
          <View style={card}>
            <T size={13} b color={grey}>
              BUDGET DES PROJETS · DÉMO
            </T>
            <T b size={25}>
              {fmt(projects.reduce((s, x) => s + x.budget, 0))} MAD
            </T>
            <T>
              {projects.length} projets ·{" "}
              {fmt(projects.reduce((s, x) => s + x.spent, 0))} MAD engagés
            </T>
            <Btn
              light
              title="Projets publics"
              on={() => open("Projets", { area: user.region || "" })}
            />
          </View>
          {[
            ["Implantation", "map-pin", "Comparer deux sites"],
            ["Rural", "compass", "Monde rural"],

            ["Pilotage", "bar-chart-2", "Pilotage"],
            ["Notifications", "bell", "Notifications"],
            ["Guide", "message-circle", "Guide WATANI"],
          ].map(([k, icon, title]) => (
            <Tap
              key={k}
              on={() => open(k)}
              style={{ ...card, ...row, padding: 15 }}
            >
              <I n={icon} />
              <T b style={{ flex: 1 }}>
                {title}
              </T>
              <I n="chevron-right" />
            </Tap>
          ))}
        </View>
      </View>
    </>
  );
}
