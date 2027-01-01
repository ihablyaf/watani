import { View } from "./settings";
import { roles, scopes } from "../workflow";
import React, { useState } from "react";

import { useApp } from "./session";
import { T, Btn, card, grey } from "./ui";

import { casa } from "./casablanca";
import { api, save } from "./client";
export const regionFor = (role) => scopes[role] || "";
export function useCasa(nav) {
  const { token, run, refresh, user } = useApp();
  return (role) =>
    run(async () => {
      if (user && !user.local) return;
      const session = "local:" + role + ":" + regionFor(role) + ":casa";
      await save(session);
      token.current = session;
      await refresh();
      const routes = [{ name: "Accueil" }];
      if (role === "responsable")
        routes.push({ name: "Carte", params: { area: casa, activity: true } });
      nav.reset({ index: routes.length - 1, routes });
    });
}
export function StartCasa({ nav }) {
  const enter = useCasa(nav);
  return (
    <View style={card}>
      <T b size={18}>
        Casablanca · 6 cas fictifs
      </T>
      <T color={grey}>
        Explorez les signalements par quartier, puis changez de rôle pour suivre
        une intervention.
      </T>
      <Btn
        icon="map-pin"
        title="Démo Casablanca"
        on={() => enter("responsable")}
      />
      <Btn
        light
        icon="users"
        title="Comptes connectés à Casablanca"
        on={() => nav.navigate("Connexion")}
      />
      <Btn
        light
        title="Rôles et permissions"
        icon="users"
        on={() => nav.navigate("Rôles")}
      />
    </View>
  );
}
export function Workshop({ nav, params = {} }) {
  const { token, run, refresh, user } = useApp();
  const [confirm, ask] = useState(false);
  const change = (role) =>
    run(async () => {
      const session = "local:" + role + ":" + regionFor(role) + ":casa";
      await save(session);
      token.current = session;
      await refresh();
      nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
      if (
        params.next &&
        role === "citoyen" &&
        (!params.params?.area || params.params.area === casa)
      )
        nav.navigate(params.next, params.params);
    });
  return (
    <View style={card}>
      <T b size={19}>
        Casablanca · Simulation locale
      </T>
      <T size={14} color={grey}>
        Les huit profils utilisent les mêmes dossiers sur cet appareil. Cette
        simulation reste séparée du serveur partagé.
      </T>
      {user?.local && (
        <>
          <Btn
            title="Carte de Casablanca"
            on={() =>
              nav.navigate("Carte", {
                area: casa,
                activity: user.role !== "national",
              })
            }
          />
          {confirm ? (
            <>
              <T>
                Les modifications et les nouveaux dossiers de cette démo seront
                effacés.
              </T>
              <Btn
                title="Restaurer les six cas"
                on={() =>
                  run(async () => {
                    await api("restart-casa", token.current, {});
                    await refresh();
                    ask(false);
                    nav.reset({ index: 0, routes: [{ name: "Accueil" }] });
                  })
                }
              />
              <Btn light title="Annuler" on={() => ask(false)} />
            </>
          ) : (
            <Btn light title="Recommencer la démo" on={() => ask(true)} />
          )}
        </>
      )}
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
      {["technicien", "chef", "commune", "province", "responsable", "national"]
        .filter((r) => r !== user?.role)
        .map((role) => (
          <Btn
            key={role}
            light
            title={
              role === "technicien"
                ? "Équipe 06 · Casablanca-Settat"
                : roles[role]
            }
            on={() => change(role)}
          />
        ))}
    </View>
  );
}
