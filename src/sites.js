import React, { useState, useMemo } from "react";
import { View } from "./settings";
import { T, Btn, Field, Heading, green, grey, card, row } from "./ui";
import places from "../data/places.json";
import anchors from "../data/anchors.json";
import { at, coverage } from "../planning";
import { Chips } from "./territory";
const f = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const initial = ["07.351.01.0", "07.351.05.05"].map((id) => ({
  id,
  point: at(anchors[id]),
}));
export function Sites({ open, params }) {
  const [radius, set] = useState("15"),
    [cost, budget] = useState("3000000"),
    [capacity, limit] = useState("25000"),
    [kind, select] = useState("Centre de santé");
  const [sites, save] = useState(initial);
  React.useEffect(() => {
    if (params.selected)
      save((list) =>
        list.map((v, i) => (i === params.slot ? params.selected : v)),
      );
  }, [params.selected]);
  const km = Number(radius.replace(",", ".")),
    ok =
      km >= 1 &&
      km <= 150 &&
      [capacity, cost].every((v) => Number.isSafeInteger(+v) && +v > 0);
  const both = useMemo(
    () =>
      ok
        ? sites.map((s) =>
            coverage(s.point, km, +cost, +capacity, places, anchors),
          )
        : [],
    [sites, km, capacity, cost, ok],
  );
  return (
    <>
      <Heading title="Comparer deux sites" />
      <T color={grey}>
        Simulation pédagogique · Les communes sont représentées par un point
        intérieur. La population de chaque commune dont le point se trouve dans
        le rayon est comptée en entier.
      </T>
      <Chips
        items={["Centre de santé", "École", "Point d’eau"]}
        current={kind}
        choose={select}
      />
      <View style={card}>
        <T b>{kind} · Hypothèses communes</T>
        <Field
          title="Rayon à vol d’oiseau, en km (1 à 150)"
          value={radius}
          on={set}
        />
        <Field title="Budget par site (MAD)" value={cost} on={budget} />
        <Field
          title="Capacité supposée en personnes"
          value={capacity}
          on={limit}
        />
      </View>
      {!ok && (
        <T>Vérifiez le rayon, le budget entier et la capacité entière.</T>
      )}
      {sites.map((s, i) => {
        const v = both[i],
          label = i ? "B" : "A";
        return (
          <View key={label} style={card}>
            <Heading title={label + " · " + places[s.id].name} />
            <T color={grey}>
              {s.point[1].toFixed(4)}, {s.point[0].toFixed(4)}
            </T>
            <Btn
              light
              icon="map-pin"
              title={"Placer le site " + label}
              on={() => open("Carte", { area: s.id, site: i })}
            />
            {v && (
              <>
                <T size={23} b color={green}>
                  {f(v.population)} habitants
                </T>
                <T>
                  {v.rows.length} communes · capacité utilisée au maximum pour{" "}
                  {f(v.served)} personnes
                </T>
                <View
                  style={{
                    backgroundColor: "#e5eee7",
                    borderRadius: 6,
                    height: 10,
                  }}
                >
                  <View
                    style={{
                      width:
                        (100 * v.population) /
                          Math.max(...both.map((x) => x.population), 1) +
                        "%",
                      backgroundColor: i ? "#c79842" : green,
                      height: 10,
                      borderRadius: 6,
                    }}
                  />
                </View>
                <T b>
                  {v.cost == null
                    ? "Ratio indisponible"
                    : f(v.cost) + " MAD par personne à capacité plafonnée"}
                </T>
                {v.rows.slice(0, 4).map((r) => (
                  <View key={r.id} style={row}>
                    <T style={{ flex: 1 }}>{places[r.id].name}</T>
                    <T>{f(r.km)} km</T>
                  </View>
                ))}
              </>
            )}
          </View>
        );
      })}
      {ok && (
        <View style={card}>
          <T b>Comparaison</T>
          <T>
            {
              both[0].rows.filter((a) =>
                both[1].rows.some((b) => a.id === b.id),
              ).length
            }{" "}
            communes dans les deux zones. Écart de population théorique de{" "}
            {f(Math.abs(both[0].population - both[1].population))} personnes.
          </T>
          <T color={grey}>
            Un point communal manque. Le modèle ignore les trajets routiers, les
            équipements existants et la répartition réelle des habitants. Aucun
            site n’est recommandé automatiquement.
          </T>
        </View>
      )}
      <Btn title="Distances rurales publiées" on={() => open("Rural")} />
    </>
  );
}
