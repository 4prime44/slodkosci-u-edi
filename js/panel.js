import { KATEGORIE, LIMITY, przefiltruj, dodajSkladniki, sprawdzWpis, el } from "./wspolne.js";
import * as baza from "./baza.js";
import { przygotujZdjecie } from "./zdjecia.js";

const $ = (id) => document.getElementById(id);
const PODPOWIEDZI = ["mąka", "jajka", "cukier", "masło", "mleko", "śmietana", "ser", "czekolada", "kakao", "orzechy", "owoce"];
const formularz = $("dodawanie");
const pusty = () => ({ kategoria: "", skladniki: [], dlaKogo: [], cechy: [], zdjecia: {} });
let stan = pusty();
let wTrakcie = 0; // ile zdjęć się jeszcze zmniejsza

function opisBledu(e) {
  const kod = e?.code || "";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(kod)) return "Zły e-mail lub hasło. Spróbuj jeszcze raz.";
  if (/too-many-requests/.test(kod)) return "Za dużo prób. Odczekaj kilka minut i spróbuj ponownie.";
  if (/permission-denied/.test(kod)) return "To konto nie ma zgody na zmiany. Sprawdź identyfikator w regułach (README, krok 4).";
  if (/resource-exhausted/.test(kod)) return "Dzisiejszy darmowy limit się skończył. Spróbuj jutro.";
  return "Nie udało się połączyć. Sprawdź internet i spróbuj ponownie.";
}

/* Logowanie */
$("logowanie").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, blad = f.querySelector(".blad"), guzik = f.querySelector(".guzik");
  blad.textContent = "";
  guzik.disabled = true;
  try { await baza.zaloguj(f.email.value.trim(), f.haslo.value); f.reset(); }
  catch (x) { console.error(x); blad.textContent = opisBledu(x); }
  guzik.disabled = false;
});
$("zapomniane").addEventListener("click", async () => {
  const f = $("logowanie"), blad = f.querySelector(".blad");
  if (!f.email.value.trim()) { blad.textContent = "Wpisz najpierw swój e-mail."; f.email.focus(); return; }
  try { await baza.przypomnijHaslo(f.email.value.trim()); blad.textContent = "Jeśli to konto istnieje, na e-mail przyjdzie link do ustawienia nowego hasła."; }
  catch (x) { console.error(x); blad.textContent = opisBledu(x); }
});
$("wyloguj").addEventListener("click", () => baza.wyloguj());

/* Formularz */
function rysuj() {
  const k = KATEGORIE[stan.kategoria];
  $("rodzaje").replaceChildren(...Object.entries(KATEGORIE).map(([id, x]) =>
    el("button", { type: "button", "aria-pressed": String(id === stan.kategoria), onclick: () => { stan.kategoria = id; $("udalo").hidden = true; rysuj(); } }, x.jeden)));
  $("reszta").hidden = !k;
  if (!k) return;
  $("opis1").textContent = stan.zdjecia[1] ? "Zmień zdjęcie" : k.zdjecie1;
  $("opis2").textContent = stan.zdjecia[2] ? "Zmień zdjęcie" : `${k.zdjecie2} (można pominąć)`;
  $("filtr-pole").hidden = !k.filtr;
  const maja = (s) => stan.skladniki.some((x) => x.toLowerCase() === s);
  $("podpowiedzi").replaceChildren(...PODPOWIEDZI.map((s) => el("button", { type: "button", "aria-pressed": String(maja(s)), onclick: () => {
    stan.skladniki = maja(s) ? stan.skladniki.filter((x) => x.toLowerCase() !== s) : dodajSkladniki(stan.skladniki, s);
    rysuj();
  } }, s)));
  $("skladniki").replaceChildren(...stan.skladniki.map((s) => el("li", {}, s, el("button", { type: "button", "aria-label": `Usuń składnik ${s}`, onclick: () => { stan.skladniki = stan.skladniki.filter((x) => x !== s); rysuj(); } }, "✕"))));
  if (!k.filtr) return;
  const { pole, pytanie, opcje } = k.filtr;
  $("filtr-pytanie").textContent = `${pytanie} (można pominąć)`;
  $("filtr-opcje").replaceChildren(...Object.entries(opcje).map(([id, n]) => el("button", { type: "button", "aria-pressed": String(stan[pole].includes(id)), onclick: () => {
    stan[pole] = stan[pole].includes(id) ? stan[pole].filter((x) => x !== id) : [...stan[pole], id];
    rysuj();
  } }, n)));
}

function dodajZPola() {
  stan.skladniki = dodajSkladniki(stan.skladniki, $("skladnik").value);
  $("skladnik").value = "";
  rysuj();
}
$("dodaj-skladnik").addEventListener("click", () => { dodajZPola(); $("skladnik").focus(); });
$("skladnik").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); dodajZPola(); } });

function odswiezZapisz() {
  $("zapisz").disabled = wTrakcie > 0;
  $("zapisz").textContent = wTrakcie > 0 ? "Przygotowuję zdjęcie…" : "Dodaj na stronę";
}
for (const nr of [1, 2]) {
  const pole = $("plik" + nr), podglad = pole.nextElementSibling;
  pole.addEventListener("change", async () => {
    const plik = pole.files[0], blad = formularz.querySelector(".blad"), moj = stan;
    if (!plik) return;
    blad.textContent = "";
    wTrakcie++; odswiezZapisz();
    try {
      const z = await przygotujZdjecie(plik);
      if (moj === stan && pole.files[0] === plik) {
        stan.zdjecia[nr] = z;
        if (podglad.src) URL.revokeObjectURL(podglad.src);
        podglad.src = URL.createObjectURL(new Blob([z.male], { type: "image/jpeg" }));
        podglad.hidden = false;
      }
    } catch (x) {
      console.error(x);
      blad.textContent = "Tego zdjęcia nie da się otworzyć. Wybierz inne, najlepiej JPG.";
      pole.value = "";
    }
    wTrakcie--; odswiezZapisz(); rysuj();
  });
}

function wyczysc() {
  stan = pusty();
  formularz.reset();
  formularz.querySelectorAll(".foto img").forEach((i) => { i.hidden = true; i.removeAttribute("src"); });
  rysuj();
}

formularz.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (wTrakcie) return;
  const blad = formularz.querySelector(".blad");
  if ($("skladnik").value.trim()) dodajZPola(); // wpisany, ale niezatwierdzony składnik też się liczy
  const nazwa = $("nazwa").value;
  blad.textContent = sprawdzWpis({ kategoria: stan.kategoria, nazwa, zdjecie1: stan.zdjecia[1] });
  if (blad.textContent) return;
  const kategoria = stan.kategoria;
  $("zapisz").disabled = true;
  $("zapisz").textContent = "Dodaję…";
  try {
    await baza.dodajWpis({
      kategoria,
      nazwa: nazwa.trim().slice(0, LIMITY.nazwa),
      opis: $("opis").value.trim().slice(0, LIMITY.opis),
      skladniki: stan.skladniki,
      dlaKogo: kategoria === "torty" ? stan.dlaKogo : [],
      cechy: kategoria === "ciasta" ? stan.cechy : [],
    }, { m: stan.zdjecia[1].male, 1: stan.zdjecia[1].duze, 2: stan.zdjecia[2]?.duze });
    wyczysc();
    $("udalo").textContent = `Dodane! „${nazwa.trim()}” jest już w zakładce ${KATEGORIE[kategoria].nazwa}.`;
    $("udalo").hidden = false;
    scrollTo(0, 0);
    await pokazWpisy();
  } catch (x) { console.error(x); blad.textContent = opisBledu(x); }
  odswiezZapisz();
});

/* Lista i usuwanie */
async function pokazWpisy() {
  const { wpisy, blad } = await baza.wczytajWpisy();
  $("lista-blad").textContent = blad ? "Nie udało się wczytać wszystkich wpisów. Odśwież stronę." : "";
  $("wpisy").replaceChildren(...Object.entries(KATEGORIE).flatMap(([id, k]) => {
    const lista = przefiltruj(wpisy, id);
    return lista.length ? [el("h3", {}, k.nazwa), el("ul", { class: "wpisy" }, ...lista.map(wiersz))] : [];
  }));
}
function wiersz(w) {
  const img = el("img", { alt: "", width: 72, height: 72, loading: "lazy" });
  baza.adresZdjecia(w, "m").then((a) => (img.src = a), () => {});
  return el("li", {}, img, el("span", {}, w.nazwa), el("button", { type: "button", "aria-label": `Usuń: ${w.nazwa}`, onclick: () => zapytaj(w) }, "Usuń"));
}
function zapytaj(w) {
  $("pytanie-tekst").textContent = `Usunąć „${w.nazwa}” ze strony?`;
  $("tak").onclick = async () => {
    $("tak").disabled = true;
    try {
      await baza.usunWpis(w);
      await pokazWpisy();
      $("udalo").textContent = `Usunięte: „${w.nazwa}”.`;
      $("udalo").hidden = false;
    } catch (x) { console.error(x); $("lista-blad").textContent = opisBledu(x); }
    $("tak").disabled = false;
    $("pytanie").close();
  };
  $("pytanie").showModal();
}
$("nie").addEventListener("click", () => $("pytanie").close());

/* Start */
$("do-strony").href = "index.html" + location.search;
rysuj();
if (!baza.skonfigurowana) {
  $("start").textContent = "Panel nie jest jeszcze podłączony. Uzupełnij js/konfiguracja.js według README.md.";
} else {
  try {
    await baza.sledzLogowanie(async (osoba) => {
      $("start").hidden = true;
      $("logowanie").hidden = Boolean(osoba);
      $("zalogowana").hidden = $("wyloguj").hidden = !osoba;
      if (osoba) await pokazWpisy().catch((x) => { console.error(x); $("lista-blad").textContent = opisBledu(x); });
      else { wyczysc(); $("udalo").hidden = true; }
    });
  } catch (x) { console.error(x); $("start").textContent = opisBledu(x); }
}
