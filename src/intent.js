// Small nearest-centroid classifier. Character trigrams allow partial and misspelled terms.
export const arabic = [
  "نسخة من عقد الازدياد",
  "رخصة الوقوف",
  "التبليغ عن مشكل في الطريق",
  "شهادة السكنى",
  "منحة دراسية",
  "اقتراح للحي",
  "موعد في الإدارة",
  "طلب تدريب",
  "تسرب أو انقطاع الماء",
  "قافلة طبية",
  "دعم فلاحي",
  "النقل المدرسي",
  "جمع النفايات",
  "عمل تطوعي",
  "انقطاع الكهرباء",
  "طلب التعمير",
  "بطاقة النقل",
  "زيارة ثقافية",
  "حجز قاعة",
  "محاكاة الأداء",
  "طلب موعد بالمركز الصحي",
];
const examples = [
  "birth certificate بغيت نسخة ديال عقد الازدياد",
  "parking permit مكان للسيارة",
  "pothole broken streetlight الطريق محفرة الزنقة مظلمة الضو خاسر",
  "residence proof شهادة السكنى فين ناخدها",
  "scholarship student منحة الطالب",
  "neighborhood idea تحسين الحومة",
  "appointment desk موعد الجماعة",
  "internship job تدريب مهني",
  "water leak outage الما تقطع تسرب المياه",
  "mobile clinic طبيب في الدوار",
  "farm irrigation سقي الأرض",
  "school bus طوبيس المدرسة",
  "garbage waste rubbish زبل فالزنقة",
  "volunteering نعاون الناس",
  "electric power outage تقطع الضو فالدار",
  "building permit رخصة البناء",
  "transit pass اشتراك الطرام",
  "museum visit زيارة المعالم",
  "room reservation حجز قاعة للجمعية",
  "payment bill أداء الفاتورة",
  "health centre booking حجز موعد طبي",
];
function vec(words) {
  const out = new Map();
  for (const word of words) {
    const s = "^" + word + "$";
    for (let i = 0; i < s.length - 2; i++) out.set(s.slice(i, i + 3), 1);
  }
  return out;
}
export function train(docs, tokens) {
  const centers = docs.map((words, i) =>
    vec([...words, ...tokens(arabic[i] + " " + examples[i])]),
  );
  return (raw) => {
    const query = vec(tokens(raw));
    return centers.map((c) => {
      let count = 0;
      for (const g of query.keys()) if (c.has(g)) count++;
      return count >= 2 ? count / Math.sqrt(query.size * c.size) : 0;
    });
  };
}
