// Zmniejsza zdjęcie z telefonu tak, żeby zmieściło się w bazie (limit dokumentu: 1 MB).
async function zmniejsz(obraz, bok, maksBajtow) {
  for (let skala = Math.min(1, bok / Math.max(obraz.naturalWidth, obraz.naturalHeight)); ; skala *= 0.8) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(obraz.naturalWidth * skala));
    c.height = Math.max(1, Math.round(obraz.naturalHeight * skala));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(obraz, 0, 0, c.width, c.height);
    for (const jakosc of [0.82, 0.7, 0.58]) {
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", jakosc));
      if (blob && blob.size <= maksBajtow) return new Uint8Array(await blob.arrayBuffer());
    }
    if (c.width < 100) throw new Error("Nie udało się zmniejszyć zdjęcia");
  }
}

export async function przygotujZdjecie(plik) {
  const adres = URL.createObjectURL(plik);
  try {
    const obraz = new Image();
    obraz.src = adres;
    await obraz.decode();
    return { duze: await zmniejsz(obraz, 1400, 600_000), male: await zmniejsz(obraz, 720, 110_000) };
  } finally {
    URL.revokeObjectURL(adres);
  }
}
