import { StaffNotes } from "./dispatch";
import { requestId } from "./live";
import { View, usePrefs } from "./settings";
import { Attach, Proof } from "./evidence";
import { technical, deadline } from "../workflow";
import { Chips } from "./territory";
import React, { useState, useEffect } from "react";
import { Image, useWindowDimensions } from "react-native";
import { useApp, refNo } from "./session";
import {
  T,
  I,
  Tap,
  Btn,
  Field,
  Heading,
  SymbolBox,
  green,
  grey,
  gold,
  row,
  card,
} from "./ui";
import { locationText } from "./atlas";
import { nextSteps, labels, statusList } from "../workflow";
import services from "../services.json";
import { api } from "./client";
import AsyncStorage from "@react-native-async-storage/async-storage";
export function Form({
  params: { kind, area = null, village = null, point = "" },
  nav,
  home,
}) {
  const { user, slots, run, refresh, token, busy, agent } = useApp();
  const [photo, image] = useState(null),
    [priority, rank] = useState("Normale");
  const { send } = useApp();
  const [request] = useState(requestId);
  const [place, p] = useState(point),
    [details, d] = useState(""),
    [slot, s] = useState(""),
    [msg, m] = useState("");
  const key =
      "draft-" +
      user.id +
      "-" +
      kind +
      (area ? "-" + area + "-" + (village || "") : ""),
    service = services[kind];
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((value) => {
        if (value) {
          const x = JSON.parse(value);
          p(point || x.place);
          d(x.details);
          m("Brouillon restauré");
        }
      })
      .catch(() => m("Lecture locale impossible"));
  }, [key, point]);
  const submit = () =>
    run(async () => {
      const { id, queued } = await send("cases", {
        request,
        kind,
        photo,
        priority,
        place,
        details,
        area,
        village,
        slot,
      });
      await AsyncStorage.removeItem(key).catch(() => {});
      if (queued) {
        home();
        return;
      }
      await refresh();
      nav.replace("Dossier", { id });
    });
  if (agent) return <Btn title="Accueil" on={home} />;
  return (
    <View style={card}>
      <SymbolBox kind={kind} />
      <Heading title={service[2]} />
      <T color={grey}>{service[5]} Données fictives uniquement.</T>
      {area && (
        <View
          style={{
            ...row,
            padding: 12,
            backgroundColor: "#e8f5ee",
            borderRadius: 12,
          }}
        >
          <I n="map-pin" />
          <T style={{ flex: 1 }} b color={green}>
            {locationText(area, village)}
          </T>
        </View>
      )}
      {point && (
        <T color={grey} size={13}>
          Vérifiez le repère avant l’envoi. Remplacez les coordonnées par une
          rue si vous préférez.
        </T>
      )}
      <Field title={service[3]} value={place} on={p} />
      {kind === 6 && (
        <>
          <Heading
            title="Créneaux"
            action="Actualiser"
            on={() => run(refresh)}
          />
          {!slots.length && <T>Aucun créneau disponible cette semaine.</T>}
          <View style={{ ...row, flexWrap: "wrap" }}>
            {slots.map((x) => (
              <Btn key={x} title={x} light={slot !== x} on={() => s(x)} />
            ))}
          </View>
        </>
      )}
      <Field
        multi
        title="Description"
        placeholder="Précisez votre demande…"
        value={details}
        on={d}
      />
      {technical.includes(kind) && (
        <>
          <T b>Priorité proposée</T>
          <Chips
            items={["Normale", "Prioritaire"]}
            current={priority}
            choose={rank}
          />
          <T color={grey} size={13}>
            Exercice uniquement. Aucune alerte aux secours. Les photos ne sont
            pas conservées dans les brouillons.
          </T>
          <Attach photo={photo} set={image} />
        </>
      )}
      <Btn disabled={busy} title="Envoyer la demande" icon="send" on={submit} />
      <Btn
        light
        title="Garder un brouillon"
        on={() =>
          run(async () => {
            await AsyncStorage.setItem(key, JSON.stringify({ place, details }));
            m("Brouillon enregistré sur cet appareil.");
          })
        }
      />
      {!!msg && <T color={green}>{msg}</T>}
    </View>
  );
}
export function Badge({ value }) {
  const c =
    value === "Refusé"
      ? "#963728"
      : value === "Validé"
        ? green
        : value === "À compléter"
          ? "#994813"
          : "#315d94";
  return (
    <View
      style={{
        backgroundColor: c + "12",
        alignSelf: "flex-start",
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 20,
      }}
    >
      <T size={13} color={c} b>
        {value}
      </T>
    </View>
  );
}
export function Cases({ compact, open, params, small }) {
  const { cases, agent, refresh, run, user } = useApp();
  const [status, filter] = useState(params.filter || "Tous"),
    [q, query] = useState("");
  useEffect(() => {
    filter(params.filter || "Tous");
  }, [params.filter]);
  const scope = params.area || "";
  const visible = cases.filter((c) => !scope || c.area?.startsWith(scope));
  const found = visible.filter(
    (c) =>
      (status === "Tous" || status === c.status) &&
      [
        refNo(c.id),
        c.name,
        services[c.kind][2],
        c.place,
        locationText(c.area, c.village),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  if (!user) return <Btn title="Connexion" on={() => open("Connexion")} />;
  return (
    <>
      <Heading
        title={agent ? "Demandes reçues" : "Mes dossiers"}
        action={compact ? "Tout voir" : "Actualiser"}
        on={() => (compact ? open("Suivi") : run(refresh))}
      />
      {!compact && (
        <>
          {!!scope && (
            <Btn
              light
              title={"Retirer le filtre · " + locationText(scope)}
              on={() => open("Suivi", { area: "" })}
            />
          )}
          <Field
            title="Rechercher"
            placeholder="Référence, nom ou service"
            value={q}
            on={query}
          />
          <View style={{ ...row, flexWrap: "wrap" }}>
            {["Tous", ...statusList].map((x) => (
              <Btn
                key={x}
                light={x !== status}
                title={
                  x +
                  " (" +
                  visible.filter((c) => x === "Tous" || c.status === x).length +
                  ")"
                }
                on={() => filter(x)}
              />
            ))}
          </View>
        </>
      )}
      {!found.length && <T color={grey}>Aucun dossier à afficher.</T>}
      {found.slice(0, compact ? 3 : undefined).map((c) => (
        <Tap
          key={c.id}
          on={() => open("Dossier", { id: c.id })}
          style={{ ...card, ...row, padding: 15 }}
        >
          <SymbolBox kind={c.kind} />
          <View style={{ flex: 1, gap: 5 }}>
            <T b>{services[c.kind][2]}</T>
            <T color={grey} size={13}>
              {refNo(c.id)} · {agent ? c.name : services[c.kind][4]}
            </T>
            {!!c.area && (
              <T size={13} color={green}>
                {locationText(c.area, c.village)}
              </T>
            )}
            {deadline(c).late && (
              <T color="#a33d1b" b>
                Délai dépassé
              </T>
            )}
            {small && <Badge value={c.status} />}
          </View>
          {!small && <Badge value={c.status} />}
          <I n="chevron-right" />
        </Tap>
      ))}
    </>
  );
}
export function Detail({ params: { id }, open }) {
  const { send, cases, run, refresh, agent, token, busy, user } = useApp(),
    [note, setNote] = useState("");
  const [photo, image] = useState(null);
  const c = cases.find((x) => x.id === id);
  if (!c) return <T>Dossier inaccessible.</T>;
  const actions = nextSteps(user, c);
  const act = (status) =>
    run(async () => {
      const result = await send(
        "cases/" + id,
        {
          revision: c.history.length,
          status,
          note,
          photo: status === "À contrôler" ? photo : null,
        },
        "PATCH",
      );
      image(null);
      setNote("");
      if (result.queued) {
        open("Accueil");
        return;
      }
      await refresh();
    });
  return (
    <>
      <Heading title={refNo(id)} action="Actualiser" on={() => run(refresh)} />
      <View style={card}>
        <Badge value={c.status} />
        <T size={22} b>
          {services[c.kind][2]}
        </T>
        <T color={grey}>
          {c.name} · {services[c.kind][4]}
        </T>
        {!!c.area && (
          <T b color={green}>
            {locationText(c.area, c.village)}
          </T>
        )}
        <T b>{c.place}</T>
        {!!c.slot && <T>{c.slot}</T>}
        <T>{c.details}</T>
        <Proof photo={c.photo} />
        {deadline(c).open && (
          <T b color={deadline(c).late ? "#a33d1b" : green}>
            {c.priority || "Normale"} ·{" "}
            {deadline(c).late
              ? "Délai dépassé · revue requise"
              : "Prochain suivi avant le"}{" "}
            {new Date(deadline(c).due).toLocaleString("fr-FR")}
          </T>
        )}
        {c.area && (
          <Btn
            title="Voir la commune"
            light
            on={() => open("Carte", { area: c.area })}
          />
        )}
      </View>
      <View style={card}>
        <T size={19} b>
          Historique
        </T>
        {c.history.map((h, i) => (
          <View key={i} style={row}>
            <I n="check-circle" />
            <View style={{ flex: 1 }}>
              <T b>
                {h.status} {h.role ? " · " + h.role : ""}
              </T>
              <T>{h.note}</T>
              <Proof photo={h.photo} />
              <T size={12} color={grey}>
                {new Date(h.at).toLocaleString("fr-FR")}
              </T>
            </View>
          </View>
        ))}
      </View>
      {!!actions.length && (
        <View style={card}>
          {!["En cours", "Intervention"].includes(actions[0]) && (
            <Field
              title={
                user.role === "technicien"
                  ? "Compte rendu"
                  : agent
                    ? "Motif ou consigne"
                    : "Votre complément"
              }
              value={note}
              on={setNote}
              multi
            />
          )}
          {actions.includes("À contrôler") && (
            <Attach photo={photo} set={image} />
          )}
          {actions.map((x) => (
            <Btn
              key={x}
              disabled={busy}
              title={labels[x]}
              light={x === "Refusé"}
              on={() => act(x)}
            />
          ))}
        </View>
      )}
      {agent && <StaffNotes c={c} open={open} />}
      <Btn light title="Tous les dossiers" on={() => open("Suivi")} />
    </>
  );
}
