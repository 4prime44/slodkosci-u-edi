// Czyste funkcje i nazwy wspólne dla strony i panelu.
export const DLA_KOGO = { dzieci: "Dla dzieci", niej: "Dla niej", niego: "Dla niego", osiemnastka: "18 urodziny", chrzest: "Chrzest Święty", komunia: "Pierwsza Komunia Święta" };
export const CECHY = { owoce: "Z owocami", galaretka: "Z galaretką", czekolada: "Z czekoladą", bakalie: "Z bakaliami i orzechami" };

// filtr: pole wpisu, po którym filtruje się zakładkę. Nowe opcje trzeba dopisać też w firestore.rules.
export const KATEGORIE = {
  torty: {
    nazwa: "Torty", jeden: "Tort",
    zdjecie1: "Zdjęcie tortu", zdjecie2: "Zdjęcie środka tortu",
    podpisy: ["Z zewnątrz", "W środku"],
    filtr: { pole: "dlaKogo", pytanie: "Dla kogo i na jaką okazję?", opcje: DLA_KOGO },
  },
  ciasta: {
    nazwa: "Ciasta", jeden: "Ciasto lub placek",
    zdjecie1: "Zdjęcie środka, żeby było widać warstwy", zdjecie2: "Zdjęcie całego ciasta",
    podpisy: ["W środku", "W całości"],
    filtr: { pole: "cechy", pytanie: "Jakie to ciasto?", opcje: CECHY },
  },
  ciastka: {
    nazwa: "Ciastka", jeden: "Ciastka",
    zdjecie1: "Zdjęcie ciastek", zdjecie2: "Drugie zdjęcie",
    podpisy: ["Pierwsze zdjęcie", "Drugie zdjęcie"],
  },
  desery: {
    nazwa: "Desery", jeden: "Deser",
    zdjecie1: "Zdjęcie deseru", zdjecie2: "Drugie zdjęcie",
    podpisy: ["Pierwsze zdjęcie", "Drugie zdjęcie"],
  },
};

export const LIMITY = { nazwa: 80, opis: 1500, skladnik: 40, skladniki: 30 };

export function przefiltruj(wpisy, kategoria, opcja = "") {
  const pole = KATEGORIE[kategoria].filtr?.pole;
  return wpisy.filter((w) => w.kategoria === kategoria && (!opcja || !pole || (w[pole] || []).includes(opcja)));
}

// Te wpisy pokazują się na końcu swojej zakładki, w tej kolejności. Pierwszy to tort „Dla niego” dodany w panelu.
export const NA_KONIEC = ["yOaW4qMDqCo4GduXlS36", "tort-minionki", "tort-komunia-storczyki", "tort-rocznica-40"];

export function polaczWpisy(zBazy, startowe, ukryte) {
  return [...zBazy].sort((a, b) => b.czas - a.czas).concat(startowe.filter((w) => !ukryte.includes(w.id)))
    .sort((a, b) => NA_KONIEC.indexOf(a.id) - NA_KONIEC.indexOf(b.id));
}

// "- mąka, - jajka" → ["mąka", "jajka"]
export function rozbijSkladniki(tekst) {
  return tekst.split(/[,;\n]+/).map((s) => s.replace(/^[\s\-–•*]+/, "").trim().slice(0, LIMITY.skladnik)).filter(Boolean);
}

export function dodajSkladniki(lista, tekst) {
  const wynik = [...lista];
  for (const s of rozbijSkladniki(tekst)) {
    if (wynik.length < LIMITY.skladniki && !wynik.some((x) => x.toLowerCase() === s.toLowerCase())) wynik.push(s);
  }
  return wynik;
}

// Zwraca komunikat dla osoby dodającej albo "" gdy wszystko gra.
export function sprawdzWpis({ kategoria, nazwa, zdjecie1 }) {
  if (!KATEGORIE[kategoria]) return "Wybierz, co dodajesz: tort, ciasto, ciastka czy deser.";
  if (!zdjecie1) return "Dodaj zdjęcie.";
  if (!nazwa.trim()) return "Wpisz nazwę.";
  return "";
}

export function el(tag, atrybuty = {}, ...dzieci) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atrybuty)) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...dzieci.filter((d) => d != null && d !== false));
  return e;
}
