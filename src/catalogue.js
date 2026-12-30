import React, { useState, useEffect } from "react";
import { View, Image, useWindowDimensions } from "react-native";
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
import services from "../services.json";
import places from "../data/places.json";
import { technical } from "../workflow";
import { Cases } from "./dossiers";
export function Home(props) {
  const { small, open } = props,
    { user, agent, cases } = useApp();
  const mobile = useWindowDimensions().width < 580;
  const live = cases.filter((c) => !["Validé", "Refusé"].includes(c.status));
  return (
    <>
      <View
        style={{
          borderRadius: 24,
          overflow: "hidden",
          backgroundColor: "#064c43",
          minHeight: mobile ? 277 : 260,
          justifyContent: mobile ? "flex-start" : "center",
        }}
      >
        <Image
          source={require("../ville.png")}
          resizeMode="stretch"
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            width: mobile ? "100%" : "59%",
            height: mobile ? 122 : "100%",
          }}
        />
        <View
          style={{
            gap: mobile ? 8 : 14,
            padding: mobile ? 19 : 32,
            paddingBottom: mobile ? 112 : 32,
            width: mobile ? "100%" : "58%",
          }}
        >
          <T size={12} b color={gold} style={{ letterSpacing: 2 }}>
            {agent ? user.role.toUpperCase() : "PORTAIL CITOYEN"} / DÉMO
          </T>
          <T
            size={mobile ? 26 : small ? 32 : 41}
            color="white"
            b
            style={{ lineHeight: mobile ? 29 : 46, letterSpacing: -1 }}
          >
            {user
              ? "Bonjour, " +
                (user.region
                  ? places[user.region].name
                  : user.name.split(" ")[0])
              : "Ma ville, mes services."}
          </T>
          <T size={mobile ? 14 : 16} color="#d6ebe4">
            {user
              ? live.length +
                " dossier(s) en attente de traitement ou de réponse."
              : "Explorez le Maroc et suivez vos démarches."}
          </T>
          <View style={row}>
            <Btn
              accent
              title={
                agent
                  ? "Traiter les dossiers"
                  : user
                    ? "Mes dossiers"
                    : "Explorer les services"
              }
              icon="arrow-right"
              on={() => open(user ? "Suivi" : "Services")}
            />
          </View>
        </View>
      </View>
      <Tap
        on={() => open("Carte")}
        style={{ ...card, ...row, backgroundColor: "#e3f3ed", padding: 15 }}
      >
        <View style={{ backgroundColor: green, padding: 11, borderRadius: 12 }}>
          <I n="map" c="white" />
        </View>
        <View style={{ flex: 1 }}>
          <T b size={17}>
            Explorer le Maroc
          </T>
          <T color={grey} size={13}>
            12 régions · 1 503 communes · 3D
          </T>
        </View>
        <I n="arrow-right" />
      </Tap>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {[
          [
            agent ? "Pilotage" : "Portefeuille",
            agent ? "bar-chart-2" : "credit-card",
            agent ? "Pilotage" : "Mes documents",
            "#dcf1ea",
          ],
          ["Projets", "layers", "Projets publics", "#fff1d7"],
          ["Rural", "compass", "Monde rural", "#e4ecff"],
          ["Guide", "message-circle", "Guide WATANI", "#fbe8df"],
        ].map(([screen, icon, label, bg]) => (
          <Tap
            key={screen}
            on={() => open(screen)}
            style={{
              ...card,
              flexBasis: small ? "46%" : "22%",
              flexGrow: 1,
              padding: 13,
              gap: 9,
            }}
          >
            <View style={{ ...row, justifyContent: "space-between" }}>
              <View
                style={{ backgroundColor: bg, padding: 9, borderRadius: 12 }}
              >
                <I n={icon} />
              </View>
              <I n="arrow-up-right" c={grey} s={15} />
            </View>
            <T b>{label}</T>
          </Tap>
        ))}
      </View>
      <Tap
        on={() => open("Projets", { type: "Avis" })}
        style={{
          ...row,
          padding: 14,
          backgroundColor: "#fceedf",
          borderRadius: 14,
        }}
      >
        <I n="bell" c="#96501f" />
        <T style={{ flex: 1 }} color="#784321" b>
          Avis locaux et bénévolat
        </T>
        <I n="chevron-right" c="#96501f" />
      </Tap>
      {agent ? (
        <Cases {...props} compact />
      ) : (
        <>
          <Catalogue {...props} compact />
          {user && <Cases {...props} compact />}
        </>
      )}
    </>
  );
}
export function Catalogue({ compact, open, small }) {
  const [q, query] = useState(""),
    { agent } = useApp();
  const cols = useWindowDimensions().width < 720 ? 2 : 4;
  if (agent) return <Btn title="Voir les demandes" on={() => open("Suivi")} />;
  const found = services
    .map((s, i) => i)
    .filter((i) =>
      services[i].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
    );
  return (
    <>
      <Heading
        title={compact ? "Services publics" : "Tous les services"}
        on={compact ? () => open("Services") : null}
        action="Tout voir"
      />
      {!compact && (
        <Field
          title="Rechercher un service"
          placeholder="Ex. bourse, voirie, résidence…"
          value={q}
          on={query}
        />
      )}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          rowGap: small ? 11 : 17,
        }}
      >
        {found.slice(0, compact ? 4 : undefined).map((i) => (
          <Tap
            key={i}
            on={() =>
              technical.includes(i)
                ? open("Carte", { request: i })
                : open("Demande", { kind: i })
            }
            style={{
              ...card,
              width: cols === 2 ? "48.5%" : "23.8%",
              gap: 8,
              padding: small ? 13 : 19,
            }}
          >
            <View style={{ ...row, justifyContent: "space-between" }}>
              <SymbolBox kind={i} />
              <I n="arrow-up-right" c="#78928a" s={17} />
            </View>
            <T b size={small ? 16 : 18}>
              {services[i][0]}
            </T>
            <T color={grey} size={14}>
              {services[i][2]}
            </T>
          </Tap>
        ))}
      </View>
      {!found.length && <T>Aucun service trouvé.</T>}
    </>
  );
}
