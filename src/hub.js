import { Allocation } from "./city";
import React, { useState, useEffect } from "react";
import { View, usePrefs } from "./settings";
import { T, I, Btn, Tap, Heading, grey, card, row } from "./ui";
import { useApp, refNo } from "./session";

import { Chips } from "./territory";
import places from "../data/places.json";
import services from "../services.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
export function Options() {
  const { lang, dark, large, change } = usePrefs();
  return (
    <>
      <Heading title="Réglages" />
      <View style={card}>
        <T b>Langue de navigation</T>
        {["Français", "العربية", "English", "ⵜⴰⵎⴰⵣⵉⵖⵜ"].map((v, i) => (
          <Btn
            key={v}
            title={v}
            light={lang !== i}
            on={() => change({ lang: i })}
          />
        ))}
        <T color={grey}>
          Navigation et raccourcis traduits en partie. Les démarches restent en
          français. Traductions à relire par des locuteurs.
        </T>
      </View>
      <View style={card}>
        <T b>Lecture et contraste</T>
        <Btn
          icon={dark ? "sun" : "moon"}
          title={dark ? "Mode clair" : "Mode sombre"}
          on={() => change({ dark: !dark })}
        />
        <Btn
          light
          title={large ? "Texte standard" : "Agrandir le texte"}
          on={() => change({ large: !large })}
        />
      </View>
    </>
  );
}
export function Inbox({ open }) {
  const { cases, user, board = [], run, refresh } = useApp();
  const [only, filter] = useState(false);
  const [since, read] = useState(0),
    key = "watani-seen-" + user.id;
  useEffect(() => {
    AsyncStorage.getItem(key).then((t) => read(Number(t) || 0));
  }, [key]);
  const items = (only ? [] : cases)
    .flatMap((c) =>
      c.history.map((h) => ({
        at: h.at,
        label: refNo(c.id) + " · " + h.status,
        desc: services[c.kind][2],
        go: () => open("Dossier", { id: c.id }),
      })),
    )
    .concat(
      board
        .filter((x) => !only || x.following)
        .flatMap((x) =>
          x.events.map((e) => ({
            at: e.at,
            label: x.title,
            desc: places[x.area].name + " · " + e.note,
            go: () => open("Projets", { area: x.area, type: x.type }),
          })),
        ),
    )
    .sort((a, b) => b.at - a.at);
  return (
    <>
      <Heading
        title="Notifications"
        action="Actualiser"
        on={() => run(refresh)}
      />
      <T color={grey}>
        Mises à jour de vos dossiers et publications publiques dans
        l’application ouverte.
      </T>
      {user.role === "citoyen" && (
        <Btn
          light
          title={only ? "Toutes les notifications" : "Chantiers suivis"}
          on={() => filter(!only)}
        />
      )}
      {!only && (
        <Btn
          light
          title={
            "Tout marquer comme lu · " +
            items.filter((x) => x.at > since).length
          }
          on={() =>
            run(async () => {
              const t = items[0]?.at || Date.now();
              await AsyncStorage.setItem(key, String(t));
              read(t);
            })
          }
        />
      )}
      {items.length === 0 && <T>Aucune nouveauté.</T>}
      {items.map((x, i) => (
        <Tap key={i} style={{ ...card, ...row }} on={x.go}>
          <I n={x.at > since ? "bell" : "check"} />
          <View style={{ flex: 1, gap: 5 }}>
            <T b>{x.label}</T>
            <T>{x.desc}</T>
            <T size={12} color={grey}>
              {new Date(x.at).toLocaleString("fr-FR")}
            </T>
          </View>
        </Tap>
      ))}
    </>
  );
}
export function Exercise({ open }) {
  const { board = [], user } = useApp();
  const [type, set] = useState("Inondation"),
    [scope, choose] = useState("07");
  const [steps, mark] = useState([]);
  const rows = board.filter(
    (x) => x.type === "Avis" && !x.closed && x.area.startsWith(scope),
  );
  return (
    <>
      <Heading title="Exercice de coordination" />
      <View style={{ ...card, backgroundColor: "#8c391d" }}>
        <T color="white" b>
          SIMULATION · Aucun appel aux secours
        </T>
        <T color="white">
          Les scénarios ne décrivent aucun événement réel. Aucune alerte n’est
          diffusée.
        </T>
      </View>
      <Chips
        items={["Inondation", "Séisme", "Incendie", "Route coupée"]}
        current={type}
        choose={(x) => {
          set(x);
          mark([]);
        }}
      />
      <Chips
        items={Object.keys(places)
          .filter((k) => k.length === 2)
          .sort()
          .map((k) => k + " · " + places[k].name)}
        current={scope + " · " + places[scope].name}
        choose={(x) => {
          choose(x.slice(0, 2));
          mark([]);
        }}
      />
      <View style={card}>
        <T b size={20}>
          {type} · {places[scope].name}
        </T>
        <T>Préparation de l’exercice · {steps.length}/4</T>
        {[
          "Délimiter la zone sur la carte",
          "Identifier le service à mobiliser",
          "Préparer un avis fictif",
          "Vérifier les inscriptions bénévoles",
        ].map((v, i) => (
          <Btn
            key={v}
            title={v}
            icon={steps.includes(i) ? "check-circle" : "circle"}
            light={!steps.includes(i)}
            on={() =>
              mark(
                steps.includes(i)
                  ? steps.filter((n) => n !== i)
                  : [...steps, i],
              )
            }
          />
        ))}
        <Btn
          title="Examiner la région"
          on={() => open("Carte", { area: scope })}
        />
      </View>
      <Allocation scope={scope} type={type} />
      <Heading title="Avis et bénévolat" />
      <T color={grey}>
        Toutes les annonces fictives ouvertes dans la région, indépendamment du
        scénario.
      </T>
      {rows.map((x) => (
        <Tap
          style={card}
          key={x.id}
          on={() => open("Projets", { area: x.area, type: "Avis" })}
        >
          <T b>{x.title}</T>
          <T>
            {x.count} volontaire(s) · {places[x.area].name}
          </T>
        </Tap>
      ))}
      {!rows.length && <T>Aucun avis ouvert dans cette région.</T>}
      <Btn title="Tous les avis" on={() => open("Projets", { type: "Avis" })} />
    </>
  );
}
