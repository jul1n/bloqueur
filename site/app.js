// Les listes sont servies telles quelles depuis le dépôt (raw.githubusercontent.com accepte
// les lectures partielles et le CORS) : on ne lit que l'en-tête de chaque fichier.
const RAW = "https://raw.githubusercontent.com/jul1n/bloqueur/master/dist/";
// La liste complète est publiée en release. GitHub n'autorise pas une page web à lire ces fichiers :
// ses chiffres viennent du résumé dist/Liste.json, écrit par le robot après chaque publication.
const RELEASE = "https://github.com/jul1n/bloqueur/releases/download/liste/";
const summary = fetch(RAW + "Liste.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
// Tant que la première release n'existe pas, l'ancienne adresse reste proposée.
const address = async (file) => (file === "Liste.txt" && (await summary) ? RELEASE : RAW) + file;
const nf = new Intl.NumberFormat("fr-FR");
const df = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

const size = (bytes) => bytes >= 1e6 ? `${nf.format(Math.round(bytes / 1e6))} Mo` : `${nf.format(Math.round(bytes / 1e3))} ko`;

async function readHead(file, bytes) {
  const res = await fetch(RAW + file, { headers: bytes ? { Range: `bytes=0-${bytes - 1}` } : {} });
  if (!res.ok) throw new Error(res.status);
  const text = await res.text();
  return text;
}

// Poids des fichiers : GitHub n'expose pas Content-Range au navigateur, l'API des contenus donne la taille
const sizes = fetch("https://api.github.com/repos/jul1n/bloqueur/contents/dist")
  .then((r) => (r.ok ? r.json() : []))
  .then((items) => Object.fromEntries(items.map((i) => [i.name, i.size])))
  .catch(() => ({}));

function headerValue(text, label) {
  const line = text.split("\n").find((l) => l.startsWith("# " + label) || l.startsWith("! " + label));
  return line ? line.slice(line.indexOf(":") + 1).trim() : null;
}

let totalDomains = 0;
let latest = null;
let netDiff = null;

async function fillCard(card) {
  const file = card.dataset.file;
  const set = (key, value, cls) => {
    const el = card.querySelector(`[data-stat="${key}"]`);
    if (el) { el.textContent = value; if (cls) el.classList.add(cls); }
  };
  card.querySelector("input").value = await address(file);
  try {
    const info = file === "Liste.txt" ? await summary : null;
    if (info) {
      set("size", size(info.octets));
      set("domains", nf.format(info.domaines));
      totalDomains += info.domaines;
      if (info.ajoutes !== null) netDiff = { added: info.ajoutes, removed: info.retires };
      latest = new Date(info.genere_le);
      return;
    }
    const isFocus = file.startsWith("LaHousse");
    const text = await readHead(file, isFocus ? 0 : 800);
    sizes.then((all) => set("size", all[file] ? size(all[file]) : "—"));
    if (isFocus) {
      const rules = text.split("\n").filter((l) => l.trim() && !l.startsWith("!")).length;
      set("domains", nf.format(rules));
      return;
    }
    const domains = Number(headerValue(text, "Domaines"));
    if (domains) { set("domains", nf.format(domains)); totalDomains += domains; }
    // L'évolution porte sur la liste entière : elle est répétée à l'identique dans les deux moitiés
    const m = (headerValue(text, "Évolution") || "").match(/\+(\d+)\s*\/\s*-(\d+)/);
    if (m) netDiff = { added: Number(m[1]), removed: Number(m[2]) };
    const when = headerValue(text, "Généré le");
    // L'horodatage est écrit par le robot GitHub, en UTC
    const date = when ? new Date(when + "Z") : null;
    if (date && !isNaN(date) && (!latest || date > latest)) latest = date;
  } catch {
    for (const key of ["domains", "size"]) set(key, "indisponible");
  }
}

const cards = [...document.querySelectorAll(".list-card")];
Promise.all(cards.map(fillCard)).then(() => {
  document.querySelector("#total-domains").textContent = totalDomains ? nf.format(totalDomains) : "plusieurs millions de";
  document.querySelector("#net-diff").textContent = netDiff
    ? `+${nf.format(netDiff.added)} / −${nf.format(netDiff.removed)} domaines`
    : "—";
  document.querySelector("#last-update").textContent = latest ? df.format(latest) : "chaque nuit";
});

for (const a of document.querySelectorAll("[data-download]")) address(a.dataset.download).then((url) => { a.href = url; });

// Fichier hosts : Focus est au format AdGuard, que le système ne lit pas. On la convertit ici.
const toHosts = (text) => {
  const domains = [...text.matchAll(/^\|\|([a-z0-9._-]+)\^(?:\$important)?\s*$/gim)].map((m) => m[1].toLowerCase());
  return { count: domains.length, text: "# LaHousse Focus, format hosts : https://jul1n.github.io/bloqueur/\n" + domains.map((d) => `0.0.0.0 ${d}\n`).join("") };
};
const hostsButton = document.querySelector("#hosts-download");
hostsButton.addEventListener("click", async () => {
  const status = document.querySelector("#hosts-status");
  hostsButton.disabled = true;
  status.textContent = "Préparation…";
  try {
    const { count, text } = toHosts(await readHead("LaHousse-Focus.txt", 0));
    if (!count) throw new Error("liste vide");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "hosts-lahousse-focus.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `${nf.format(count)} domaines enregistrés.`;
  } catch {
    status.textContent = "La liste n’a pas pu être lue. Réessayez dans un moment.";
  }
  hostsButton.disabled = false;
});

// Copier l'adresse
for (const btn of document.querySelectorAll(".url-row .copy")) {
  btn.addEventListener("click", async () => {
    const input = btn.parentElement.querySelector("input");
    try { await navigator.clipboard.writeText(input.value); }
    catch { input.select(); document.execCommand("copy"); }
    btn.textContent = "Copié ✓";
    btn.classList.add("done");
    setTimeout(() => { btn.textContent = "Copier"; btn.classList.remove("done"); }, 1800);
  });
}
for (const input of document.querySelectorAll(".url-row input")) input.addEventListener("focus", () => input.select());

// Onglets d'installation (clavier : flèches gauche/droite)
const tabs = [...document.querySelectorAll('[role="tab"]')];
function select(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
  tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") select(tabs[(i + 1) % tabs.length]);
    if (e.key === "ArrowLeft") select(tabs[(i - 1 + tabs.length) % tabs.length]);
  });
});
