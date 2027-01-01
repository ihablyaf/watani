import { casa } from "./casablanca";
import services from "./services";
import { pointOf, at } from "../planning";
import anchors from "../data/anchors.json";
import { View, usePrefs } from "./settings";
import { streets } from "./street";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { communeAt } from "./geography";
import { Chips } from "./territory";
import { initialBoard } from "../civic";
import access from "../data/access.json";
const demo = initialBoard();
import React, { useMemo, useState, useEffect } from "react";
import {
  useWindowDimensions,
  TextInput,
  Keyboard,
  Linking,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import places from "../data/places.json";
import villages from "../data/villages.json";
import shapes from "../data/shapes.json";
import { mapDocument } from "./mapDocument";
import MapFrame from "./MapFrame";
import { useApp } from "./session";
import { Tap, T, I, Btn, card, row, green, ink, grey } from "./ui";

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\s'’.-]/g, "")
    .replace(/[إأآ]/g, "ا");
const parent = (k) => (k.length > 6 ? k.slice(0, 6) : k.slice(0, -4));
const units = Object.keys(places).sort();
const index = units.map((k) => [
  k,
  normalize(places[k].name + " " + places[k].ar),
]);
const names = {
  region: "Région",
  province: "Province",
  prefecture: "Préfecture",
  rural: "Commune rurale",
  urban: "Commune urbaine",
};
const count = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export function locationText(area, village) {
  if (!places[area]) return "";
  const douar = villages[area]?.find((v) => v[2] === village);
  return [douar?.[0], places[area].name, places[area.slice(0, 2)].name]
    .filter(Boolean)
    .join(" · ");
}
export function Atlas({ open, nav, params, small }) {
  const { dark } = usePrefs();
  const { user, agent, cases, board = demo, run, fail } = useApp(),
    { height } = useWindowDimensions();
  const [area, choose] = useState(
      params.area || (user?.casaDemo && params.site == null ? casa : ""),
    ),
    [village, selectVillage] = useState(null),
    [query, search] = useState(""),
    [max, limit] = useState(12),
    [saved, star] = useState("");
  const [full, expand] = useState(false),
    [mode, layer] = useState(
      params.activity ? "Activité" : dark ? "Nuit" : "Plan",
    ),
    [pin, setPin] = useState(null),
    [focus, setFocus] = useState(null);
  const mark = (point) => {
    setFocus(null);
    setPin(point);
  };
  useEffect(() => {
    if (params.area)
      pick(
        params.area,
        villages[params.area]?.find((v) => v[2] === params.village) || null,
      );
  }, [params.area, params.village]);
  const local = area.length > 6,
    entry = places[area],
    province = area.slice(0, 6),
    region = area.slice(0, 2);
  const key = "favorite-" + (user?.id ?? "guest");
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((v) => star(places[v] ? v : ""))
      .catch(() => {});
  }, [key]);
  const children = useMemo(
    () => units.filter((k) => parent(k) === area),
    [area],
  );
  const mapIds = useMemo(
    () => (local ? (shapes[area] ? [area] : [province]) : children),
    [area, children],
  );
  const values = useMemo(
    () =>
      Object.fromEntries(
        mapIds.map((id) => [
          id,
          (mode === "Dossiers"
            ? cases
            : board.filter((x) => x.type === "Projet")
          ).filter((x) => x.area?.startsWith(id)).length,
        ]),
      ),
    [mode, board, cases, mapIds],
  );
  const features = useMemo(
    () =>
      mode !== "Activité"
        ? []
        : cases
            .filter(
              (c) =>
                c.area?.startsWith(area) &&
                anchors[c.area] &&
                !["Confirmé", "Refusé", "Validé"].includes(c.status),
            )
            .map((c) => ({
              id: c.id,
              numbered: !!c.district,
              point: pointOf(c.place) || at(anchors[c.area]),
              exact: !!pointOf(c.place),
            })),
    [mode, area, cases],
  );
  const year =
    mode === "Comparer" || mode === "Satellite"
      ? 2024
      : mode === "2018"
        ? 2018
        : null;
  const html = useMemo(
    () =>
      year || ["Plan", "Nuit", "Activité"].includes(mode)
        ? streets(
            local && !shapes[area] ? province : area,
            mode === "Nuit",
            pin,
            year,
            features,
            mode === "Comparer",
            focus,
          )
        : mapDocument(mapIds, mode, values, pin),
    [area, mapIds, mode, values, pin, year, features, focus],
  );
  const gps = () =>
    run(async () => {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted)
        throw Error(
          "Position non autorisée. La recherche manuelle reste disponible.",
        );
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const k = communeAt(coords.latitude, coords.longitude);
      if (!k)
        throw Error(
          "Aucun contour communal trouvé ici. Choisissez un territoire manuellement.",
        );
      pick(k);
      mark({ latitude: coords.latitude, longitude: coords.longitude });
      if (!["Plan", "Nuit", "Satellite", "2018"].includes(mode))
        layer("Limites");
    });

  const q = normalize(query);
  const options = useMemo(() => {
    if (!q)
      return local
        ? (villages[area] || []).map((v) => [area, v])
        : children.map((k) => [k]);
    const list = index
      .filter(([k, n]) => n.includes(q) || k === query)
      .map(([k]) => [k]);
    if (/[\u0600-\u06ff]/.test(q))
      for (const [k, rows] of Object.entries(villages)) {
        for (const v of rows)
          if (normalize(v[0]).includes(q)) list.push([k, v]);
      }
    return list;
  }, [area, q, children]);
  const pick = (k, v = null) => {
    if (k && !places[k]) return;

    choose(k);
    mark(null);
    expand(false);
    Haptics.selectionAsync().catch(() => {});
    selectVillage(v);
    search("");
    limit(12);
    Keyboard.dismiss();
  };
  const submit = (kind) => {
    if (user?.casaDemo && area !== casa)
      return fail("Les dépôts de démonstration sont limités à Casablanca.");
    open("Demande", {
      kind,
      area,
      village: village?.[2] || null,
      point: pin
        ? pin.latitude.toFixed(5) + ", " + pin.longitude.toFixed(5)
        : "",
    });
  };
  const outsideDemo = user?.casaDemo && area !== casa;
  const target = area ? cases.filter((c) => c.area?.startsWith(area)) : cases;
  const info = (
    <View style={{ gap: 12 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T b size={22}>
            {village?.[0] || entry?.name || "Maroc"}
          </T>
          <T color={grey} size={14}>
            {village
              ? entry.name + " · " + village[1]
              : entry
                ? names[entry.type] + "  ·  " + entry.ar
                : "12 régions  ·  75 provinces et préfectures"}
          </T>
        </View>
        {local && (
          <Tap
            label="Commune favorite"
            style={{ padding: 12 }}
            on={async () => {
              const val = saved === area ? "" : area;
              await AsyncStorage.setItem(key, val);
              star(val);
            }}
          >
            <I
              n={saved === area ? "check-circle" : "star"}
              c={saved === area ? green : "#b96d16"}
              s={24}
            />
          </Tap>
        )}
      </View>
      {!village && (
        <View style={{ ...row, flexWrap: "wrap" }}>
          <T b color={green}>
            {entry ? count(entry.pop) + " habitants" : "1 503 communes"}
          </T>
          <T color={grey}>·</T>
          <T color={grey}>
            {!area
              ? "33 189 douars"
              : local
                ? (villages[area]?.length || 0) + " douars répertoriés"
                : children.length +
                  (region === area ? " provinces / préfectures" : " communes")}
          </T>
        </View>
      )}
      {!!village && (
        <T size={13} color={grey}>
          Le tracé représente la commune. Le douar n’est pas géolocalisé.
        </T>
      )}
      {local && !shapes[area] && (
        <T color={grey}>
          Contour communal indisponible. Affichage de la province.
        </T>
      )}
      {local && shapes[area] && (
        <T size={13} color={grey}>
          {pin
            ? "Repère · " +
              pin.latitude.toFixed(5) +
              ", " +
              pin.longitude.toFixed(5) +
              " · modifiable dans la demande"
            : ["Plan", "Nuit", "Satellite", "2018"].includes(mode)
              ? "Touchez une rue pour placer le repère de votre demande."
              : mode === "Relief"
                ? "Touchez la commune pour passer en 2D, puis placez un repère."
                : "En 2D, touchez la commune pour poser un repère."}
        </T>
      )}
      {pin && <Btn light title="Effacer le repère" on={() => mark(null)} />}
      {local && params.site != null && anchors[area] && (
        <Btn
          title="Utiliser cet emplacement"
          on={() =>
            nav.popTo("Implantation", {
              slot: params.site,
              selected: {
                id: area,
                point: pin ? [pin.longitude, pin.latitude] : at(anchors[area]),
              },
            })
          }
        />
      )}
      {local &&
        !agent &&
        !outsideDemo &&
        params.site == null &&
        params.kind == null && (
          <Btn light title="Proposer" on={() => submit(5)} />
        )}
      {village && (
        <View style={card}>
          <T b>Distances moyennes · HCP 2024</T>
          {["Route goudronnée", "École primaire", "Centre de santé"].map(
            (label, i) => (
              <T key={label}>
                {label} ·{" "}
                {access[village[2]][i + 1] != null
                  ? access[village[2]][i + 1] + " km"
                  : "Non publiée"}
              </T>
            ),
          )}
        </View>
      )}
      {local && (
        <Btn
          title="Tableau communal"
          icon="grid"
          on={() => open("Ville", { area })}
        />
      )}

      <View style={row}>
        <View style={{ flex: 1 }}>
          <Btn light title="Projets" on={() => open("Projets", { area })} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn
            light
            title="Avis locaux"
            on={() => open("Projets", { area, type: "Avis" })}
          />
        </View>
      </View>
      <Btn
        light
        title="Accès aux services ruraux"
        on={() => open("Rural", { area })}
        icon="bar-chart-2"
      />
      {!!user && !!target.length && (
        <Btn
          light
          title={"Dossiers du territoire (" + target.length + ")"}
          icon="folder"
          on={() => open("Suivi", { area })}
        />
      )}
      {!area && !!saved && (
        <Btn
          light
          title={places[saved].name}
          icon="star"
          on={() => pick(saved)}
        />
      )}
    </View>
  );
  const list = (
    <View style={{ gap: 8 }}>
      <T b size={16}>
        {q
          ? "Résultats (" + options.length + ")"
          : local
            ? "Douars"
            : area
              ? "Choisir un territoire"
              : "Les 12 régions"}
      </T>
      {!options.length && (
        <T color={grey}>
          {q
            ? "Aucun résultat. Essayez un nom en arabe ou en français."
            : "Aucun douar répertorié pour cette commune."}
        </T>
      )}
      {options.slice(0, max).map(([k, v]) => (
        <Tap
          key={v?.[2] || k}
          style={{
            ...row,
            paddingVertical: 10,
            borderBottomWidth: 1,
            borderColor: "#e1ebe6",
          }}
          on={() => pick(k, v)}
        >
          <View
            style={{
              backgroundColor: "#e0f2ea",
              minWidth: 35,
              height: 35,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {k.length === 2 ? (
              <T size={13} b color={green}>
                {k}
              </T>
            ) : (
              <I n={v ? "home" : "map-pin"} s={17} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <T b>{v?.[0] || places[k].name}</T>
            <T color={grey} size={13}>
              {v
                ? places[k].name +
                  " · " +
                  v[1] +
                  " · " +
                  places[k.slice(0, 2)].name
                : (mode === "Projets" || mode === "Dossiers"
                    ? values[k] + " " + mode.toLowerCase() + " · "
                    : "") +
                  places[k].ar +
                  "  ·  " +
                  (q && k.length > 2
                    ? places[parent(k)].name
                    : count(places[k].pop) + " hab.")}
            </T>
          </View>
          <I n="chevron-right" s={17} />
        </Tap>
      ))}
      {options.length > max && (
        <Btn title="Afficher la suite" light on={() => limit(max + 20)} />
      )}
      <T color={grey} size={11}>
        HCP · RGPH 2024 via Morocco Communes (CC BY 4.0). Limites indicatives ©
        contributeurs OpenStreetMap (ODbL). Mosaïque NASA Blue Marble (non
        actualisée en direct). Relief amplifié · Mapzen, USGS et NOAA. Les noms
        des douars sont disponibles en arabe.
      </T>
    </View>
  );
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View
        style={{
          ...row,
          backgroundColor: "white",
          borderRadius: 16,
          paddingHorizontal: 14,
          minHeight: 46,
          borderWidth: 1,
          borderColor: "#d7e6df",
        }}
      >
        <I n="search" />
        <TextInput
          accessibilityLabel="Rechercher un territoire"
          placeholder="Ville, commune ou دوار…"
          placeholderTextColor={grey}
          value={query}
          onChangeText={(v) => {
            search(v);
            limit(12);
          }}
          style={{
            flex: 1,
            fontSize: 16,
            color: dark ? "white" : ink,
            paddingVertical: 11,
          }}
        />
        {!query && (
          <Tap
            label="Trouver ma commune avec le GPS"
            on={gps}
            style={{ padding: 9 }}
          >
            <I n="crosshair" />
          </Tap>
        )}
        <Tap
          label="Agrandir ou réduire la carte"
          on={() => expand(!full)}
          style={{ padding: 8 }}
        >
          <I n={full ? "minimize" : "maximize"} />
        </Tap>
        {!!query && (
          <Tap label="Effacer" on={() => search("")}>
            <I n="x" />
          </Tap>
        )}
      </View>
      {q ? (
        <ScrollView keyboardShouldPersistTaps="handled">{list}</ScrollView>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ ...row, minHeight: 36 }}
          >
            {["", region, province, area]
              .filter((x, i, a) => a.indexOf(x) === i)
              .map((k) => (
                <Tap
                  key={"path" + k}
                  style={{ ...row, paddingVertical: 7 }}
                  on={() => pick(k)}
                >
                  <T size={14} color={green} b>
                    {k ? places[k].name : "Maroc"}
                  </T>
                  {k !== area && <I n="chevron-right" s={14} />}
                </Tap>
              ))}
          </ScrollView>
          <Chips
            items={[
              "Plan",
              ...(user && user.role !== "national" ? ["Activité"] : []),
              "Satellite",
              "Comparer",
              "2018",
              "Nuit",
              "Relief",

              "Limites",
              "Population",
              "Projets",
              ...(user ? ["Dossiers"] : []),
            ]}
            current={mode}
            choose={layer}
          />
          {mode === "Activité" && (
            <T color={grey} size={12}>
              {features.length} dossiers actifs ·{" "}
              {user?.casaDemo
                ? "Touchez un numéro pour ouvrir le dossier fictif."
                : "Orange position saisie, bleu repère communal. Touchez un point."}{" "}
              © OpenStreetMap · OpenFreeMap
            </T>
          )}
          {!!year && (
            <View style={{ gap: 2 }}>
              <Tap
                on={() =>
                  Linking.openURL(
                    "https://cloudless.eox.at/license-non-commercial",
                  )
                }
              >
                <T color={green} size={11}>
                  EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH
                  (Contains modified Copernicus Sentinel data{" "}
                  {mode === "Comparer" ? "2018 & 2024" : year}) · CC BY-NC-SA
                  4.0 ↗
                </T>
              </Tap>
              <T size={11} color={grey}>
                OpenFreeMap © OpenMapTiles © OpenStreetMap · Noms actuels,
                images annuelles
              </T>
            </View>
          )}
          {["Nuit", "Plan"].includes(mode) && (
            <T size={11} color={grey}>
              En ligne · OpenFreeMap © OpenMapTiles © OpenStreetMap · Zones
              consultées transmises.
            </T>
          )}
          {["Population", "Projets", "Dossiers"].includes(mode) && (
            <T color={grey} size={12}>
              Vert foncé = valeur élevée · maximum{" "}
              {count(
                Math.max(
                  ...mapIds.map((k) =>
                    mode === "Population" ? places[k].pop : values[k],
                  ),
                ),
              )}{" "}
              {mode === "Population" ? "habitants" : mode.toLowerCase()}
            </T>
          )}
          <View
            style={{
              flex: 1,
              flexDirection: small ? "column" : "row",
              gap: 12,
              minHeight: 0,
            }}
          >
            <View
              style={{
                flex: full ? 1 : small ? undefined : 1.45,
                height:
                  small && !full
                    ? Math.max(112, Math.min(height * 0.39, height - 530))
                    : undefined,
                borderRadius: 21,
                overflow: "hidden",
                backgroundColor: "#d1ece7",
              }}
            >
              <MapFrame
                key={mode + area}
                html={html}
                onPick={(k) => {
                  if (typeof k === "string" && k.startsWith("case:")) {
                    const id = Number(k.slice(5));
                    if (cases.some((c) => c.id === id)) open("Dossier", { id });
                    return;
                  }
                  if (
                    typeof k === "string" &&
                    year &&
                    /^(streetView|external):/.test(k)
                  ) {
                    const [action, coords] = k.split(":");
                    const [lat, lng] = coords.split(",").map(Number);
                    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return;
                    if (action === "streetView") {
                      setFocus([lng, lat]);
                      layer("Plan");
                    } else {
                      Linking.openURL(
                        `https://www.google.com/maps/@?api=1&map_action=map&center=${lat}%2C${lng}&zoom=18&basemap=satellite`,
                      ).catch(() => fail("Google Maps indisponible."));
                    }
                    return;
                  }
                  if (typeof k === "string" && k.startsWith("route:")) {
                    const [lat, lng] = k.slice(6).split(",").map(Number);
                    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
                      Linking.openURL(
                        "https://www.google.com/maps/dir/?api=1&destination=" +
                          lat +
                          "," +
                          lng,
                      ).catch(() => fail("Itinéraire indisponible."));
                    return;
                  }
                  if (typeof k === "string" && k.startsWith("geo:")) {
                    const [zoom, latitude, longitude] = k
                      .slice(4)
                      .split(",")
                      .map(Number);
                    if (![zoom, latitude, longitude].every(Number.isFinite))
                      return;
                    const hit = communeAt(latitude, longitude);
                    if (!hit)
                      return fail(
                        "Choisissez un point dans une commune répertoriée au Maroc.",
                      );
                    if (zoom < 6.5) return pick(hit.slice(0, 2));
                    if (zoom < 9) return pick(hit.slice(0, 6));
                    if (hit !== area) pick(hit);
                    if (zoom >= 12) {
                      mark({ latitude, longitude });
                      expand(false);
                    }
                    return;
                  }
                  if (
                    typeof k === "string" &&
                    k.startsWith("pin:") &&
                    local &&
                    shapes[area]
                  ) {
                    const [latitude, longitude] = k
                      .slice(4)
                      .split(",")
                      .map(Number);
                    if (communeAt(latitude, longitude) === area) {
                      mark({ latitude, longitude });
                      if (!["Plan", "Nuit"].includes(mode)) layer("Limites");
                      expand(false);
                    } else
                      fail("Ce repère est hors de la commune sélectionnée.");
                    return;
                  }
                  if (mapIds.includes(k) && !local) pick(k);
                }}
              />
            </View>
            {!full && (
              <ScrollView
                key={area + (village?.[2] || "")}
                style={{ flex: 1, backgroundColor: "white", borderRadius: 18 }}
                contentContainerStyle={{ padding: 16, gap: 18 }}
                keyboardShouldPersistTaps="handled"
              >
                {user?.casaDemo && area === casa && mode === "Activité" && (
                  <View style={{ gap: 12 }}>
                    <T b size={19}>
                      Casablanca · Interventions
                    </T>
                    {cases
                      .filter((c) => c.area === casa)
                      .map((c) => (
                        <Tap
                          key={c.id}
                          on={() => open("Dossier", { id: c.id })}
                          style={{ ...row, gap: 10, paddingVertical: 5 }}
                        >
                          <View
                            style={{
                              backgroundColor: features.some(
                                (f) => f.id === c.id,
                              )
                                ? "#b4431b"
                                : green,
                              borderRadius: 18,
                              width: 32,
                              height: 32,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <T b color="white">
                              {c.id}
                            </T>
                          </View>
                          <View style={{ flex: 1 }}>
                            <T b>
                              {c.district || "Casablanca"} ·{" "}
                              {services[c.kind][2]}
                            </T>
                            <T size={13} color={grey}>
                              {c.status}
                              {c.priority === "Prioritaire"
                                ? " · Prioritaire"
                                : ""}
                            </T>
                          </View>
                          <I n="chevron-right" s={16} />
                        </Tap>
                      ))}
                  </View>
                )}
                {outsideDemo && !agent && params.site == null && (
                  <Btn
                    title="Revenir à Casablanca pour signaler"
                    on={() => pick(casa)}
                  />
                )}
                {local && !outsideDemo && !agent && params.site == null && (
                  <Btn
                    icon="map-pin"
                    title={
                      params.kind != null
                        ? "Choisir cette commune"
                        : params.request != null
                          ? "Continuer la démarche"
                          : "Signaler un problème"
                    }
                    on={() =>
                      params.kind != null
                        ? nav.popTo("Demande", {
                            kind: params.kind,
                            area,
                            village: village?.[2] || null,
                          })
                        : submit(params.request ?? 2)
                    }
                  />
                )}
                {info}
                {list}
              </ScrollView>
            )}
          </View>
        </>
      )}
    </View>
  );
}
