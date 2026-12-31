import React, { useState, useEffect, useContext, createContext } from "react";
import { View as Raw } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
const dictionary = {
  Signaler: ["بلّغ", "Report"],
  "Rendez-vous": ["المواعيد", "Appointments"],
  Assistant: ["المساعد", "Assistant"],
  "Comparer deux sites": ["مقارنة موقعين", "Compare sites"],
  "Mes espaces": ["فضاءاتي", "My spaces"],
  "Exercice de coordination": ["تمرين التنسيق", "Coordination exercise"],
  Notifications: ["الإشعارات", "Notifications"],
  "Langue de navigation": ["لغة التصفح", "Navigation language"],
  "Mode sombre": ["الوضع الداكن", "Dark mode"],
  "Mode clair": ["الوضع الفاتح", "Light mode"],
  "Agrandir le texte": ["تكبير النص", "Larger text"],
  "Texte standard": ["الحجم العادي", "Standard text"],
  "Lecture et contraste": ["القراءة والتباين", "Reading and contrast"],
  "Tableau communal": ["لوحة الجماعة", "Town dashboard"],
  Plan: ["الخريطة", "Map"],
  Satellite: ["القمر الصناعي", "Satellite"],
  Comparer: ["مقارنة", "Compare"],
  Relief: ["التضاريس", "Terrain"],
  Limites: ["الحدود", "Boundaries"],
  Activité: ["النشاط", "Activity"],
  Population: ["السكان", "Population"],
  Nuit: ["ليلي", "Night"],
  Projets: ["المشاريع", "Projects"],
  Tous: ["الكل", "All"],
  "Envoyer la demande": ["إرسال الطلب", "Submit request"],
  "Adresse e-mail": ["البريد الإلكتروني", "Email"],
  "Mot de passe": ["كلمة المرور", "Password"],
  "Se connecter": ["تسجيل الدخول", "Sign in"],
  "Se déconnecter": ["تسجيل الخروج", "Sign out"],
  "Mon portefeuille": ["محفظتي", "My wallet"],
  Portefeuille: ["المحفظة", "Wallet"],
  Dossiers: ["الملفات", "Cases"],
  "Avis locaux": ["إعلانات محلية", "Local notices"],
  Historique: ["السجل", "History"],
  Déposé: ["تم الإيداع", "Submitted"],
  "En cours": ["قيد المعالجة", "In progress"],
  Validé: ["تمت المصادقة", "Approved"],
  Refusé: ["مرفوض", "Rejected"],
  Confirmé: ["مؤكد", "Confirmed"],
  Affecté: ["تم التعيين", "Assigned"],
  "À contrôler": ["للمراجعة", "For review"],
  Intervention: ["تدخل", "Intervention"],
  "À compléter": ["معلومات ناقصة", "More information needed"],
  Réouvert: ["أعيد فتحه", "Reopened"],
  Description: ["الوصف", "Description"],
  "Suivi prévu": ["المتابعة", "Follow-up"],
  "Accès aux services ruraux": ["الخدمات القروية", "Rural access"],

  Accueil: ["الرئيسية", "Home", "ⴰⵙⵏⵓⴱⴳ"],
  Services: ["الخدمات", "Services", "ⵉⵎⵥⵍⴰ"],
  Carte: ["الخريطة", "Map", "ⵜⴰⴽⴰⵕⴹⴰ"],
  Suivi: ["تتبع", "Tracking", "ⴰⴹⴼⴰⵕ"],
  Compte: ["حسابي", "Account", "ⴰⵎⵉⴹⴰⵏ"],
  Connexion: ["دخول", "Sign in", "ⴰⴽⵛⵛⵓⵎ"],
  Retour: ["رجوع", "Back", "ⵜⵓⵖⴰⵍⵉⵏ"],
  "Explorer le Maroc": ["اكتشف المغرب", "Explore Morocco", "ⵙⵙⵏ ⵍⵎⵖⵔⵉⴱ"],
  "Mes documents": ["وثائقي", "My documents", "ⵉⵙⵍⴽⵉⵏⵏⵓ"],
  "Projets publics": ["المشاريع العمومية", "Public projects", "ⵉⵙⵏⴼⴰⵔⵏ"],
  "Monde rural": ["العالم القروي", "Rural areas", "ⴰⵎⴰⴹⴰⵍ ⴰⴼⴰⵔⴰⵏ"],
  "Guide WATANI": ["دليل وطني", "WATANI guide", "WATANI"],
  "Explorer les services": ["اكتشف الخدمات", "Explore services", "ⵙⵙⵏ ⵉⵎⵥⵍⴰ"],
  "Ma ville, mes services.": [
    "مدينتي، خدماتي",
    "My city, my services.",
    "ⵜⴰⵎⴷⵉⵏⵜ ⵉⵏⵓ",
  ],
  "Mes dossiers": ["ملفاتي", "My cases", "ⵉⴽⴰⵔⴰⵎⵏ"],
  "Tous les services": ["جميع الخدمات", "All services", "ⴰⴽⴽⵯ ⵉⵎⵥⵍⴰ"],
  Actualiser: ["تحديث", "Refresh", "ⵙⵎⵓⵜⵜⵉ"],
  "Tout voir": ["الكل", "View all", "ⴰⴽⴽⵯ"],
  "Mon compte": ["حسابي", "My account", "ⴰⵎⵉⴹⴰⵏ"],
  Réglages: ["الإعدادات", "Settings", "ⵜⵉⵙⵖⴰⵍ"],
};
const Pref = createContext({});
export const usePrefs = () => useContext(Pref);
export function SettingsProvider({ children }) {
  const [prefs, set] = useState({ dark: false, large: false, lang: 0 });
  useEffect(() => {
    AsyncStorage.getItem("watani-prefs")
      .then((v) => v && set(JSON.parse(v)))
      .catch(() => {});
  }, []);
  const change = (patch) => {
    const v = { ...prefs, ...patch };
    set(v);
    AsyncStorage.setItem("watani-prefs", JSON.stringify(v)).catch(() => {});
  };
  return (
    <Pref.Provider
      value={{
        ...prefs,
        change,
        translate: (v) =>
          typeof v === "string"
            ? Object.prototype.hasOwnProperty.call(dictionary, v)
              ? dictionary[v][prefs.lang - 1] || v
              : v
            : v,
      }}
    >
      {children}
    </Pref.Provider>
  );
}
const light = (c) =>
  typeof c === "string" && (c === "white" || /^#[def][a-f0-9]{5}$/i.test(c));
export function surface(s) {
  if (!s || !light(s.backgroundColor)) return s;
  return {
    ...s,
    backgroundColor: s.backgroundColor === "white" ? "#142e2d" : "#224440",
    borderColor: "#375450",
  };
}
export const View = React.forwardRef(({ style, ...props }, ref) => {
  const { dark } = usePrefs();
  return <Raw {...props} ref={ref} style={dark ? surface(style) : style} />;
});
export const textColor = (c) =>
  c === "white" || light(c) || c === "#ffda91"
    ? c
    : c === "#076653"
      ? "#80e0c1"
      : c === "#526b66"
        ? "#c0d6d0"
        : c?.startsWith("#9") || c?.startsWith("#a")
          ? "#ffc596"
          : "#f4faf7";
