import { View, usePrefs } from "./settings";
import { Samples, Receipt } from "./evidence";
import { arabic, train } from "./intent";
import React, { useState, useEffect } from "react";
import { Platform, AppState, Linking } from "react-native";
import * as Speech from "expo-speech";
import * as Auth from "expo-local-authentication";
import * as Print from "expo-print";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  T,
  I,
  Tap,
  Btn,
  Heading,
  Field,
  card,
  row,
  green,
  grey,
  gold,
} from "./ui";
import { refNo, useApp } from "./session";
import services from "../services.json";
import { technical } from "../workflow";

const lexicon = [
  "naissance extrait nouveau né عقد الازدياد الولادة ازدياد",
  "parking voiture stationnement permis موقف السيارة باركينغ",
  "trou route lampe rue éclairage lampadaire cassé voirie زنقة حفرة ضو الطريق الإنارة",
  "résidence logement adresse سكنى السكن شهادة",
  "université études bourse étudiant منحة الجامعة قراية",
  "idée projet quartier اقتراح الحي فكرة",
  "rendez vous rdv guichet موعد الإدارة",
  "emploi stage formation travail تدريب خدمة شغل",
  "eau coupure fuite robinet الماء الما تسرب مقطوع",
  "caravane médicale santé طبيب الصحة قافلة",
  "agriculture agriculteur irrigation فلاح الفلاحة سقي",
  "transport scolaire bus école نقل مدرسي المدرسة",
  "déchets ordures collecte poubelle propreté وسخ الزبل النفايات",
  "bénévole volontariat solidarité تطوع تضامن",
  "électricité électrique panne courant الكهرباء التيار",
  "construction permis urbanisme travaux التعمير البناء",
  "tramway train bus abonnement بطاقة النقل الترام",
  "monument visite musée tourism زيارة متحف",
  "association salle club جمعية قاعة",
  "paiement facture amende دفع أداء فاتورة",
  "appointment consultation clinique موعد مستشفى",
];
const tokens = (s) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, "")
    .split(/[^a-z0-9\u0600-\u06ff]+/)
    .filter(
      (x) =>
        x.length > 2 &&
        ![
          "les",
          "une",
          "des",
          "mon",
          "pour",
          "dans",
          "avec",
          "بغيت",
          "ديال",
          "عندي",
        ].includes(x),
    );
const docs = services.map(
  (s, i) => new Set(tokens(s[0] + " " + s[2] + " " + lexicon[i])),
);
const predict = train(docs, tokens);
function find(q) {
  const scores = predict(q);
  const words = new Set(tokens(q));
  return docs
    .map((doc, i) => ({
      i,
      score:
        (scores[i] >= 0.12 ? scores[i] * 6 : 0) +
        [...words].reduce(
          (sum, w) =>
            sum +
            (doc.has(w)
              ? Math.log(
                  (docs.length + 1) / docs.filter((d) => d.has(w)).length,
                )
              : 0),
          0,
        ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
export function Guide({ open }) {
  const [q, set] = useState(""),
    { cases, agent } = useApp();
  const queryCases =
    /\b(dossiers?|suivi|statut|reports?|status)\b|ملف|طلباتي|فين وصل/i.test(q);
  const number = q.match(/[0-9]+/)?.[0];
  const visible = queryCases
    ? cases.filter((x) => !number || x.id === Number(number))
    : [];
  const found = queryCases ? [] : find(q);
  useEffect(
    () => () => {
      Speech.stop().catch(() => {});
    },
    [],
  );
  const [msg, say] = useState("");
  return (
    <>
      <Heading title="Guide WATANI" />
      <T color={grey}>
        Orientation locale en français, arabe, darija et anglais. Les
        suggestions sont à vérifier. Utilisez le micro de votre clavier pour
        dicter.
      </T>
      <Field
        title="Quel est votre besoin ?"
        placeholder="Ex. fuite d’eau dans mon quartier"
        value={q}
        on={set}
      />
      <View style={{ ...row, flexWrap: "wrap" }}>
        {[
          ...(cases.length ? ["Suivi de mes dossiers"] : []),
          "Bourse d’études",
          "تسرب الماء",
          "Transport scolaire",
          "ضو الزنقة",
        ].map((v) => (
          <Btn key={v} light title={v} on={() => set(v)} />
        ))}
      </View>
      {queryCases && (
        <View style={card}>
          <T b>Suivi · {visible.length} résultat(s) dans votre espace</T>
          {!visible.length && (
            <T>Vérifiez la référence et votre connexion au compte concerné.</T>
          )}
          {visible.slice(0, 5).map((c) => (
            <Tap
              key={c.id}
              on={() => open("Dossier", { id: c.id })}
              style={{ gap: 4 }}
            >
              <T b color={green}>
                {refNo(c.id)} · {services[c.kind][2]}
              </T>
              <T>
                {c.status} · {c.history.at(-1).note}
              </T>
              <T size={13} color={grey}>
                {c.history.length} étapes ·{" "}
                {new Date(c.history.at(-1).at).toLocaleString("fr-FR")}
              </T>
            </Tap>
          ))}
        </View>
      )}
      {!!q && !queryCases && !found.length && (
        <T>
          Je n’ai trouvé aucune démarche correspondante. Essayez « eau », «
          stage » ou consultez le catalogue.
        </T>
      )}
      {!!msg && <T color={grey}>{msg}</T>}
      {found.map(({ i }) => {
        const s = services[i],
          text =
            s[2] +
            ". " +
            s[5] +
            " " +
            (technical.includes(i)
              ? "Choisissez une commune et précisez le lieu. "
              : "") +
            "Champ à préparer. " +
            s[3];
        const pending = cases.filter(
          (c) =>
            c.kind === i &&
            !["Validé", "Refusé", "Confirmé"].includes(c.status),
        );
        return (
          <View style={card} key={i}>
            <T b size={20}>
              {s[2]}
            </T>
            <T
              color={green}
              b
              style={{ writingDirection: "rtl", textAlign: "right" }}
            >
              {arabic[i]}
            </T>
            <T>{s[5]}</T>
            <Btn
              light
              title="استمع بالعربية"
              icon="volume-2"
              on={async () => {
                await Speech.stop();
                Speech.speak(
                  arabic[i] +
                    (technical.includes(i)
                      ? "، اختر الجماعة على الخريطة وحدد المكان"
                      : "، افتح الطلب وأدخل المعلومات التجريبية"),
                  {
                    language: "ar-MA",
                    onError: () => say("Voix arabe indisponible."),
                  },
                );
              }}
            />
            <T b color={green}>
              {s[3]}
            </T>
            {!!pending.length && (
              <Btn
                title={"Dossier similaire · " + refNo(pending[0].id)}
                light
                on={() => open("Dossier", { id: pending[0].id })}
              />
            )}
            <Btn
              title="Écouter en français"
              icon="volume-2"
              light
              on={async () => {
                await Speech.stop();
                Speech.speak(text, {
                  language: "fr-FR",
                  onError: () =>
                    say("Lecture audio indisponible sur cet appareil."),
                });
              }}
            />
            {!agent && (
              <Btn
                title={
                  technical.includes(i)
                    ? "Localiser la demande"
                    : "Ouvrir la démarche"
                }
                on={() =>
                  technical.includes(i)
                    ? open("Carte", { request: i })
                    : open("Demande", { kind: i })
                }
              />
            )}
          </View>
        );
      })}
      {!agent && (
        <Btn title="Tous les services" light on={() => open("Services")} />
      )}
    </>
  );
}
const escapeHTML = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function Wallet({ open }) {
  const { user, cases, run } = useApp();
  const [unlocked, show] = useState(false),
    [doc, docName] = useState(""),
    [day, date] = useState(""),
    [list, store] = useState([]);
  const key = "deadlines-" + user.id;
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((v) => store(JSON.parse(v || "[]")))
      .catch(() => {});
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background") show(false);
    });
    return () => sub.remove();
  }, [key]);
  const save = (next) =>
    run(async () => {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      store(next);
      docName("");
      date("");
    });
  const unlock = () =>
    run(async () => {
      if (Platform.OS !== "web" && !user.local) {
        const r = await Auth.authenticateAsync({
          promptMessage: "Accéder aux justificatifs",
          cancelLabel: "Annuler",
        });
        if (!r.success)
          throw Error("Accès annulé. Vérifiez le verrouillage du téléphone.");
      }
      show(true);
    });
  if (!unlocked)
    return (
      <View style={card}>
        <I n="lock" s={32} />
        <Heading title="Portefeuille" />
        <T>
          {user.local || Platform.OS === "web"
            ? "Les justificatifs sont fictifs. Verrouillage système réservé au mode connecté sur mobile."
            : "Confirmez votre identité avec le verrouillage du téléphone."}
        </T>
        <Btn title="Ouvrir le portefeuille" on={unlock} />
      </View>
    );
  const print = (c) =>
    run(async () => {
      const html =
        '<html lang="fr"><meta charset="utf-8"><body style="padding:48px;font-family:sans-serif;color:#064c43"><h2>WATANI · SIMULATION</h2><h1>Récépissé de dépôt</h1><h3>' +
        refNo(c.id) +
        " · " +
        services[c.kind][2] +
        "</h3><p>" +
        escapeHTML(user.name) +
        "</p><p>" +
        new Date(c.history[0].at).toLocaleString("fr-FR") +
        "</p><p>État du dossier au moment de l’édition · " +
        c.status +
        "</p><hr><strong>Exercice universitaire sans valeur administrative. Aucun acte officiel délivré.</strong></body></html>";
      if (Platform.OS === "web") {
        const win = window.open("", "_blank");
        if (!win) throw Error("Autorisez la fenêtre d’impression.");
        win.opener = null;
        win.document.write(html);
        win.document.close();
        win.print();
      } else await Print.printAsync({ html });
    });
  return (
    <>
      <Heading
        title="Portefeuille"
        action="Verrouiller"
        on={() => show(false)}
      />
      <View style={{ ...card, backgroundColor: "#064c43" }}>
        <T color={gold} b>
          WATANI / PROFIL FICTIF
        </T>
        <T color="white" size={24} b>
          {user.name}
        </T>
        <T color="white">{user.email}</T>
        <T color={gold}>Sans valeur administrative</T>
      </View>
      <Samples />
      <View style={card}>
        <T size={19} b>
          Mes échéances
        </T>
        {list.map((v, i) => {
          const left = Math.ceil((Date.parse(v.day) - Date.now()) / 86400000);
          return (
            <View key={i} style={row}>
              <View style={{ flex: 1 }}>
                <T b>{v.name}</T>
                <T color={left <= 30 ? "#a24520" : grey}>
                  {v.day} ·{" "}
                  {left < 0
                    ? "Expiré"
                    : left === 0
                      ? "Aujourd’hui"
                      : left + " jours"}
                </T>
              </View>
              <Tap
                label="Supprimer cette échéance"
                on={() => save(list.filter((_, j) => i !== j))}
              >
                <I n="trash-2" />
              </Tap>
            </View>
          );
        })}
        <Field
          title="Document fictif"
          placeholder="Ex. carte de transport"
          value={doc}
          on={docName}
        />
        <Field title="Expiration (AAAA-MM-JJ)" value={day} on={date} />
        <Btn
          title="Ajouter une échéance"
          on={() => {
            if (
              !doc.trim() ||
              !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
              !Number.isFinite(Date.parse(day)) ||
              new Date(day).toISOString().slice(0, 10) !== day
            )
              return run(() => {
                throw Error("Indiquez un document et une date valide.");
              });
            save(
              [...list, { day, name: doc.trim() }].sort((a, b) =>
                a.day.localeCompare(b.day),
              ),
            );
          }}
        />
        <T size={12} color={grey}>
          Rappels visibles ici uniquement. N’enregistrez pas de numéro de pièce.
        </T>
      </View>
      <Heading title="Récépissés" />
      {!cases.length && <T>Votre prochain dépôt apparaîtra ici.</T>}
      {cases.map((c) => (
        <View key={c.id} style={card}>
          <T b>
            {refNo(c.id)} · {services[c.kind][2]}
          </T>
          <T>
            {c.status} {c.slot || ""}
          </T>
          {!!c.receipt && <Receipt code={c.receipt} />}
          <Btn
            title="Imprimer le récépissé"
            light
            icon="printer"
            on={() => print(c)}
          />
        </View>
      ))}
    </>
  );
}
