// Czyste funkcje i nazwy wspólne dla strony i panelu.
export const KATEGORIE = {
  torty: {
    nazwa: "Torty", jeden: "Tort",
    zdjecie1: "Zdjęcie tortu", zdjecie2: "Zdjęcie środka tortu",
    podpisy: ["Z zewnątrz", "W środku"],
  },
  ciasta: {
    nazwa: "Ciasta", jeden: "Ciasto lub placek",
    zdjecie1: "Zdjęcie środka, żeby było widać warstwy", zdjecie2: "Zdjęcie całego ciasta",
    podpisy: ["W środku", "W całości"],
  },
  ciastka: {
    nazwa: "Ciastka", jeden: "Ciastka",
    zdjecie1: "Zdjęcie ciastek", zdjecie2: "Drugie zdjęcie",
    podpisy: ["Pierwsze zdjęcie", "Drugie zdjęcie"],
  },
};

export const DLA_KOGO = { dzieci: "Dla dzieci", niej: "Dla niej", niego: "Dla niego" };

export const LIMITY = { nazwa: 80, opis: 1500, skladnik: 40, skladniki: 30 };

export function przefiltruj(wpisy, kategoria, dlaKogo = "") {
  return wpisy.filter((w) => w.kategoria === kategoria && (!dlaKogo || (w.dlaKogo || []).includes(dlaKogo)));
}

export function polaczWpisy(zBazy, startowe, ukryte) {
  return [...zBazy].sort((a, b) => b.czas - a.czas).concat(startowe.filter((w) => !ukryte.includes(w.id)));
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
  if (!KATEGORIE[kategoria]) return "Wybierz, co dodajesz: tort, ciasto czy ciastka.";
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
