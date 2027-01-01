import React, { useState } from "react";
import { View } from "./settings";
import {
  T,
  Btn,
  I,
  Tap,
  card,
  row,
  green,
  grey,
  gold,
  Heading,
  SymbolBox,
} from "./ui";
import { useApp } from "./session";
import { deadline, pilot } from "../workflow";
import places from "../data/places.json";
import services from "./services";
import { initialBoard } from "../civic";

const demo = initialBoard();
const themes = [
  ["Eau", 8, [8]],
  ["Électricité", 14, [14]],
  ["Propreté", 12, [12]],
  ["Voirie", 2, [2]],
  ["Vie citoyenne", 5, [5, 13]],
  ["Autres incidents", 22, [22]],
  ["Urbanisme", 15, [15, 3]],
];
export function City({ open, params }) {
  const { user, board = demo, cases, agent } = useApp(),
    area = params.area;
  const rows = cases.filter((c) => c.area === area),
    projects = board.filter((x) => x.area === area && x.type === "Projet");
  const [selected, pick] = useState(0);
  const [label, id, kinds] = themes[selected],
    group = rows.filter((c) => kinds.includes(c.kind));
  const openCases = group.filter((c) => deadline(c).open);
  return (
    <>
      <Heading title={places[area]?.name || "Commune"} />
      <View style={{ ...card, backgroundColor: "#07483f" }}>
        <T b color={gold}>
          VIE COMMUNALE · EXERCICE
        </T>
        <T color="white" size={27} b>
          {places[area]?.pop.toLocaleString("fr-FR")} habitants
        </T>
        <T color="#d6ece7">
          {projects.length} projets ·{" "}
          {projects.reduce((n, x) => n + x.budget, 0).toLocaleString("fr-FR")}{" "}
          MAD prévus
        </T>
        <Btn
          accent
          title="Voir les projets"
          on={() => open("Projets", { area })}
        />
      </View>
      <T color={grey}>
        Les compteurs couvrent uniquement vos dossiers autorisés dans cette
        commune. Ils ne mesurent pas l’état des réseaux publics.
      </T>
      <View style={{ ...row, flexWrap: "wrap" }}>
        {themes.map(([t, i, ids], pos) => (
          <Tap
            key={t}
            style={{
              ...card,
              width: "48%",
              padding: 13,
              gap: 8,
              borderColor: selected === pos ? green : "#d8e6dd",
              borderWidth: 2,
            }}
            on={() => pick(pos)}
          >
            <SymbolBox kind={i} />
            <T b>{t}</T>
            <T color={grey}>
              {
                rows.filter((r) => ids.includes(r.kind) && deadline(r).open)
                  .length
              }{" "}
              en cours
            </T>
          </Tap>
        ))}
      </View>
      <View style={card}>
        <T b size={19}>
          {label}
        </T>
        <T>
          {group.length} dossiers ·{" "}
          {openCases.filter((c) => deadline(c).late).length} hors délai
        </T>
        {!agent && (!user?.casaDemo || area === pilot) && (
          <Btn
            title={services[id][2]}
            on={() => open("Demande", { kind: id, area })}
          />
        )}
        {group.slice(0, 5).map((c) => (
          <Btn
            light
            key={c.id}
            title={"WT–" + c.id + " · " + c.status}
            on={() => open("Dossier", { id: c.id })}
          />
        ))}
        <Btn
          light
          title="Voir sur le plan"
          on={() =>
            open("Carte", {
              area,
              activity: !!user && user.role !== "national",
            })
          }
        />
      </View>
    </>
  );
}
