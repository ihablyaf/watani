// Small nearest-centroid classifier. Character trigrams allow partial and misspelled terms.
export const arabic = {
  0: "نسخة من عقد الازدياد",
  2: "التبليغ عن مشكل في الطريق",
  3: "شهادة السكنى",
  5: "اقتراح للحي",
  8: "تسرب أو انقطاع الماء",
  12: "جمع النفايات",
  13: "عمل تطوعي",
  14: "انقطاع الكهرباء",
  15: "طلب التعمير",
};
const examples = {
  0: "birth certificate بغيت نسخة ديال عقد الازدياد",
  2: "pothole broken streetlight الطريق محفرة الزنقة مظلمة الضو خاسر",
  3: "residence proof شهادة السكنى فين ناخدها",
  5: "neighborhood idea تحسين الحومة",
  8: "water leak outage الما تقطع تسرب المياه",
  12: "garbage waste rubbish زبل فالزنقة",
  13: "volunteering نعاون الناس",
  14: "electric power outage تقطع الضو فالدار",
  15: "building permit رخصة البناء",
};
function vec(words) {
  const out = new Map();
  for (const word of words) {
    const s = "^" + word + "$";
    for (let i = 0; i < s.length - 2; i++) out.set(s.slice(i, i + 3), 1);
  }
  return out;
}
export function train(docs, tokens, ids) {
  const centers = docs.map((words, i) =>
    vec([...words, ...tokens(arabic[ids[i]] + " " + examples[ids[i]])]),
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
