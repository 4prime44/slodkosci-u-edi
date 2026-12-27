import { KATEGORIE, przefiltruj, el } from "./wspolne.js";
import { MESSENGER } from "./konfiguracja.js";
import { wczytajWpisy, adresZdjecia } from "./baza.js";

const $ = (id) => document.getElementById(id);
const okno = $("okno");
let wpisy = null;
let opcja = "";

document.querySelectorAll("[data-messenger]").forEach((a) => (a.href = MESSENGER));

const kategoria = () => (KATEGORIE[location.hash.slice(1)] ? location.hash.slice(1) : "torty");

const obserwator = new IntersectionObserver((pozycje) => {
  for (const p of pozycje) if (p.isIntersecting) { obserwator.unobserve(p.target); p.target.wczytaj(); }
}, { rootMargin: "400px" });

function zdjecie(wpis) {
  const img = el("img", { alt: wpis.nazwa, width: 540, height: 720 });
  img.wczytaj = () => adresZdjecia(wpis, "m").then((a) => (img.src = a), () => img.classList.add("brak"));
  obserwator.observe(img);
  return img;
}

function listaSkladnikow(wpis) {
  if (!wpis.skladniki?.length) return null;
  return el("div", { class: "skladniki" }, el("h4", {}, "Składniki"), el("ul", {}, ...wpis.skladniki.map((s) => el("li", {}, s))));
}

// Tort ogląda się z zewnątrz: samo duże zdjęcie. Nazwa zostaje w alt dla czytników ekranu.
const kartaTortu = (w) => el("li", {}, el("button", { type: "button", class: "tort", onclick: () => otworz(w) }, zdjecie(w)));

// Przy ciastach i ciastkach liczy się środek: opis i składniki od razu obok zdjęcia.
const kartaCiasta = (w) => el("li", { class: "ciasto" },
  el("button", { type: "button", "aria-label": `Powiększ zdjęcie: ${w.nazwa}`, onclick: () => otworz(w) }, zdjecie(w)),
  el("div", {}, el("h3", {}, w.nazwa), w.opis && el("p", { class: "opis" }, w.opis), listaSkladnikow(w)));

function pokaz() {
  const k = kategoria();
  document.querySelectorAll(".zakladki a").forEach((a) => {
    if (a.hash === "#" + k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $("tytul").textContent = KATEGORIE[k].nazwa;
  const { filtr } = KATEGORIE[k];
  $("filtry").hidden = !filtr;
  $("filtry").setAttribute("aria-label", filtr?.pytanie ?? "");
  $("filtry").replaceChildren(...Object.entries({ "": "Wszystkie", ...filtr?.opcje }).map(([id, n]) =>
    el("button", { type: "button", "aria-pressed": String(id === opcja), onclick: () => { opcja = id; pokaz(); $("filtry").querySelector('[aria-pressed="true"]').focus(); } }, n)));
  if (!wpisy) return;
  obserwator.disconnect();
  const wybrane = przefiltruj(wpisy, k, opcja);
  $("lista").replaceChildren(wybrane.length
    ? el("ul", { class: k === "torty" ? "torty" : "ciasta" }, ...wybrane.map(k === "torty" ? kartaTortu : kartaCiasta))
    : el("p", { class: "pusto" }, "Tu jeszcze nic nie ma. Napisz na Messengerze, co Ci się marzy."));
}

function otworz(w) {
  const podpisy = KATEGORIE[w.kategoria].podpisy;
  $("okno-nazwa").textContent = w.nazwa;
  // Przy torcie okno pokazuje tylko duże zdjęcie i przycisk do Messengera.
  const tort = w.kategoria === "torty";
  okno.classList.toggle("sam-tort", tort);
  $("okno-nazwa").classList.toggle("ukryj", tort);
  $("okno-opis").textContent = w.opis || "";
  $("okno-opis").hidden = $("okno-skladniki").hidden = tort;
  $("okno-skladniki").replaceChildren(...[listaSkladnikow(w)].filter(Boolean));
  const img = $("okno-img");
  const ustaw = async (nr) => {
    const znak = (img.dataset.znak = `${w.id}_${nr}`);
    $("okno-przelacz").querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === nr)));
    img.alt = w.maDrugie ? `${w.nazwa}, ${podpisy[nr - 1].toLowerCase()}` : w.nazwa;
    try {
      // Najpierw miniatura, żeby okno nie było puste podczas ładowania.
      if (nr === 1) { const m = await adresZdjecia(w, "m"); if (img.dataset.znak === znak) img.src = m; }
      const a = await adresZdjecia(w, String(nr));
      if (img.dataset.znak === znak) img.src = a;
    } catch (e) { console.error(e); }
  };
  $("okno-przelacz").replaceChildren(...(w.maDrugie ? podpisy.map((p, i) => el("button", { type: "button", onclick: () => ustaw(i + 1) }, p)) : []));
  img.removeAttribute("src");
  ustaw(1);
  okno.showModal();
}

okno.querySelector(".zamknij").addEventListener("click", () => okno.close());
okno.addEventListener("click", (e) => { if (e.target === okno) okno.close(); });
addEventListener("hashchange", () => { opcja = ""; pokaz(); });

// Zakładka przewija na początek listy zamiast skakać po stronie.
document.querySelector(".zakladki").addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a) return;
  e.preventDefault();
  if (location.hash !== a.hash) { history.pushState(null, "", a.hash); opcja = ""; }
  pokaz();
  const gora = $("galeria").getBoundingClientRect().top + scrollY - document.querySelector(".zakladki").offsetHeight;
  if (scrollY > gora) scrollTo(0, gora);
});
addEventListener("popstate", () => { opcja = ""; pokaz(); });

pokaz();
try {
  const wynik = await wczytajWpisy();
  wpisy = wynik.wpisy;
  if (wynik.blad) { $("komunikat").textContent = "Nie udało się wczytać najnowszych wypieków. Odśwież stronę za chwilę."; $("komunikat").hidden = false; }
  pokaz();
} catch (e) {
  console.error(e);
  $("komunikat").textContent = "Nie udało się wczytać wypieków. Sprawdź internet i odśwież stronę.";
  $("komunikat").hidden = false;
}
