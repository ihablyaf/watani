import React, { useState } from "react";
import { View } from "./settings";
import { useApp, refNo } from "./session";
import { T, I, Tap, Btn, card, row, green, grey, gold } from "./ui";
import { roles, canRead, nextSteps, labels } from "../workflow";
import { casaCases } from "./casablanca";
import { useCasa, regionFor } from "./workshop";
import places from "../data/places.json";

const territoryActions = [
  "Prendre en charge un dossier, demander un complément ou le refuser.",
  "Affecter une intervention à une équipe, puis valider le travail ou le renvoyer.",
  "Écrire une note interne pour les équipes autorisées.",
];
const profiles = {
  citoyen: [
    "user",
    "Citoyen",
    "Mes propres demandes",
    [
      "Déposer une demande avec une localisation et une photo facultatives.",
      "Suivre le traitement, compléter le dossier et consulter le reçu.",
      "Confirmer une résolution technique ou rouvrir le dossier. Suivre et soutenir des projets.",
    ],
    "Les notes internes restent réservées aux équipes.",
  ],
  agent: [
    "clipboard",
    "Coordination",
    "Dossiers de Casablanca",
    [
      ...territoryActions,
      "Publier des avis et gérer les budgets et l’avancement des projets.",
    ],
    "Le compte de démonstration est limité à Casablanca.",
  ],
  technicien: [
    "tool",
    "Terrain",
    "Missions techniques de ma région",
    [
      "Voir les missions affectées, en intervention ou à contrôler.",
      "Démarrer le travail et transmettre un compte rendu avec une photo facultative.",
      "Échanger des notes internes avec les équipes.",
    ],
    "La validation finale revient au service chargé du contrôle.",
  ],
  chef: [
    "check-square",
    "Chef technique",
    "Dossiers techniques de ma commune",
    territoryActions,
    "Voirie, eau, déchets, énergie et autres incidents.",
  ],
  commune: [
    "home",
    "Commune",
    "Tous les dossiers de ma commune",
    territoryActions,
    "Les autres communes et la publication de projets sont exclues.",
  ],
  province: [
    "map-pin",
    "Province",
    "Communes de ma province ou préfecture",
    territoryActions,
    "Le périmètre s’arrête aux limites de la province ou préfecture.",
  ],
  responsable: [
    "map",
    "Région",
    "Toutes les provinces de ma région",
    [
      ...territoryActions,
      "Publier des avis et des projets, actualiser les dépenses et l’avancement.",
    ],
    "Les dossiers des autres régions restent privés.",
  ],
  national: [
    "bar-chart-2",
    "National",
    "Indicateurs agrégés par région",
    [
      "Consulter les volumes de dossiers, les retards et les résolutions.",
      "La démo nationale présente uniquement les données de Casablanca.",
    ],
    "Aucun accès aux fiches individuelles ni aux notes internes.",
  ],
};
const samples = casaCases(0);
export function RoleGuide({ nav, open }) {
  const { user, cases } = useApp();
  const enter = useCasa(nav);
  const [selected, pick] = useState(user?.role || "citoyen");
  const [index, select] = useState(0);
  const [icon, , scope, actions, limit] = profiles[selected];
  const current = user?.role === selected;
  const territory =
    current && (user.casaDemo ? "Casablanca" : places[user.region]?.name);
  const example = samples[index];
  const actor = {
    role: selected,
    region: regionFor(selected),
    id: samples[0].uid,
  };
  const allowed = canRead(actor, example);
  const steps = nextSteps(actor, example);
  const actionable = current && cases.find((c) => nextSteps(user, c).length);
  return (
    <>
      <View style={{ gap: 5 }}>
        <T b size={26}>
          Qui peut faire quoi ?
        </T>
        <T color={grey} size={14}>
          Choisissez un rôle pour consulter ses droits. Votre session reste
          inchangée.
        </T>
      </View>
      <View style={{ ...row, flexWrap: "wrap", gap: 8 }}>
        {Object.entries(profiles).map(([key, [symbol, title]]) => {
          const active = key === selected;
          return (
            <Tap
              key={key}
              on={() => pick(key)}
              label={roles[key]}
              style={{
                ...row,
                width: "48%",
                flexGrow: 1,
                gap: 7,
                minHeight: 46,
                padding: 9,
                borderWidth: 1,
                borderRadius: 12,
                borderColor: active ? green : "#d6e6e0",
                backgroundColor: active ? green : "white",
              }}
            >
              <I n={symbol} s={16} c={active ? "white" : green} />
              <T size={13} b color={active ? "white" : green}>
                {title}
              </T>
              {user?.role === key && (
                <I n="check-circle" s={14} c={active ? gold : green} />
              )}
            </Tap>
          );
        })}
      </View>
      <View style={{ ...card, padding: 0, overflow: "hidden", gap: 0 }}>
        <View style={{ backgroundColor: "#064c43", padding: 17, gap: 5 }}>
          <View style={row}>
            <I n={icon} c={gold} s={16} />
            <T color={gold} size={12} b>
              {current ? "MON RÔLE" : "PÉRIMÈTRE"}
            </T>
          </View>
          <T b size={21} color="white">
            {roles[selected]}
          </T>
          <T size={14} color="white">
            {scope}
            {territory ? " · " + territory : ""}
          </T>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          {actions.map((text) => (
            <View key={text} style={{ ...row, alignItems: "flex-start" }}>
              <I n="check" s={18} />
              <T size={14}>{text}</T>
            </View>
          ))}
          <View
            style={{
              ...row,
              borderTopColor: "#d6e6e0",
              borderTopWidth: 1,
              paddingTop: 12,
            }}
          >
            <I n="info" s={17} />
            <T size={13} color={grey}>
              {limit}
            </T>
          </View>
          {current ? (
            <Btn
              title={
                actionable
                  ? "Traiter " + refNo(actionable.id)
                  : selected === "national"
                    ? "Voir le pilotage"
                    : "Voir mes dossiers"
              }
              icon="arrow-right"
              on={() =>
                actionable
                  ? open("Dossier", { id: actionable.id })
                  : open(selected === "national" ? "Pilotage" : "Suivi")
              }
            />
          ) : (
            (!user || user.local) && (
              <Btn
                title="Essayer ce rôle à Casablanca"
                icon="play"
                on={() => enter(selected)}
              />
            )
          )}
        </View>
      </View>
      <View style={card}>
        <T b size={18}>
          Casablanca · Cas pratiques
        </T>
        <T size={13} color={grey}>
          Six exemples fixes au début de la démo. Changez de rôle pour comparer
          les actions sur le même dossier.
        </T>
        <View style={{ ...row, justifyContent: "space-between" }}>
          {[-1, 1].map((delta, i) => (
            <React.Fragment key={delta}>
              {i === 1 && (
                <View style={{ flex: 1, alignItems: "center" }}>
                  <T b>{example.district}</T>
                  <T color={grey} size={13}>
                    {index + 1} / {samples.length} · {example.status}
                  </T>
                </View>
              )}
              <Tap
                label={i ? "Cas suivant" : "Cas précédent"}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: "#e6f4ee",
                }}
                on={() =>
                  select((index + delta + samples.length) % samples.length)
                }
              >
                <I n={i ? "chevron-right" : "chevron-left"} />
              </Tap>
            </React.Fragment>
          ))}
        </View>
        <T size={14}>{example.details.split(" · ")[1]}</T>
        <T b color={green}>
          {roles[selected]}
        </T>
        <T size={14}>
          {!allowed
            ? "Dossier individuel inaccessible à ce rôle."
            : steps.length
              ? steps.map((step) => labels[step]).join("  ·  ")
              : "Consultation possible. Aucun changement de statut à cette étape."}
        </T>
      </View>
    </>
  );
}
