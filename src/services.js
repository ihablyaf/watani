import catalogue from "../services.json";
// Stable IDs for existing receipts. Archived services cannot be submitted.
const archive = {
  1: ["Mobilité", "truck", "Stationnement résidentiel", null, "Mobilité"],
  4: ["Éducation", "book-open", "Bourse d’études", null, "Éducation"],
  6: [
    "Rendez-vous",
    "calendar",
    "Rendez-vous au guichet",
    null,
    "Guichet civil",
  ],
  7: ["Emploi", "briefcase", "Candidature à un stage", null, "Emploi"],
  9: ["Santé", "heart", "Caravane médicale", null, "Santé"],
  10: ["Agriculture", "sun", "Appui agricole", null, "Agriculture"],
  11: ["Transport", "navigation", "Transport scolaire", null, "Éducation"],
  16: ["Transport", "navigation", "Carte de transport", null, "Mobilité"],
  17: ["Tourisme", "map", "Visite culturelle", null, "Culture"],
  18: [
    "Associations",
    "users",
    "Réservation de salle",
    null,
    "Vie associative",
  ],
  19: ["Paiements", "credit-card", "Simulation de règlement", null, "Régie"],
  20: ["Santé", "calendar", "Demande de rendez-vous", null, "Accueil"],
};
export default {
  ...archive,
  ...catalogue,
  22: [
    "Autre incident",
    "alert-circle",
    "Autre signalement",
    "Lieu et repère",
    "Coordination",
    "Précisez le problème observé.",
  ],
};
