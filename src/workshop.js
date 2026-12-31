import { View, usePrefs } from "./settings";
import { roles, scopes } from "../workflow";
import React, { useState } from "react";
import {} from "react-native";
import { useApp } from "./session";
import { T, Btn, card, grey } from "./ui";
import places from "../data/places.json";
import { save } from "./client";
export function Workshop({ nav, params = {} }) {
  const { token, run, refresh, user, cases } = useApp();
  const [show, expand] = useState(false);
  const change = (role, region = "") =>
    run(async () => {
      token.current = "local:" + role + ":" + region;
      await save(token.current);
      await refresh();
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
      if (params.next && role === "citoyen")
        nav.navigate(params.next, params.params);
    });
  const region = cases
    .find((c) => c.area && c.status === "Affecté")
    ?.area.slice(0, 2);
  return (
    <View style={card}>
      <T b size={19}>
        Simulation hors ligne
      </T>
      <T size={14} color={grey}>
        Testez les différents rôles sur ce téléphone. Les dossiers fictifs
        restent sur l’appareil, séparés du serveur.
      </T>
      {user?.role !== "citoyen" && (
        <Btn light title="Citoyen" icon="user" on={() => change("citoyen")} />
      )}
      {user?.role !== "agent" && (
        <Btn
          light
          title="Agent de coordination"
          icon="clipboard"
          on={() => change("agent")}
        />
      )}
      {Object.entries(scopes).map(([role, k]) => (
        <Btn
          key={role}
          light
          title={roles[role] + (k ? " · " + places[k].name : "")}
          on={() => change(role, k || "")}
        />
      ))}
      {region && (
        <Btn
          title={"Équipe " + region + " · " + places[region].name}
          on={() => change("technicien", region)}
        />
      )}
      <Btn
        light
        title={show ? "Masquer les équipes" : "Équipes techniques"}
        icon="tool"
        on={() => expand(!show)}
      />
      <Btn
        light
        title="Responsables régionaux"
        icon="briefcase"
        on={() => expand(show === "chief" ? false : "chief")}
      />
      {show &&
        Object.keys(places)
          .filter((k) => k.length === 2)
          .sort()
          .map((k) => (
            <Btn
              light
              key={k}
              title={
                (show === "chief" ? "Responsable " : "Équipe ") +
                k +
                " · " +
                places[k].name
              }
              on={() =>
                change(show === "chief" ? "responsable" : "technicien", k)
              }
            />
          ))}
    </View>
  );
}
