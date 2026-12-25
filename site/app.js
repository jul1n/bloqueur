import { REQUETES, focusExtrait, jugerComplete, jugerFocus, jugerRequete, lireListe, lireNom } from "./regles.js";

const $ = (s) => document.querySelector(s);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const nf = new Intl.NumberFormat("fr-FR");
const df = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const NOMS = { focus: "LaHousse Focus", complete: "Liste complète" };

// La liste Focus est lue en entier sur GitHub, une seule fois, et seulement quand elle sert.
// La liste complète est publiée en release, que GitHub n'autorise pas une page web à lire :
// ses chiffres viennent du résumé dist/Liste.json, écrit par le robot après chaque publication.
const RAW = "https://raw.githubusercontent.com/jul1n/bloqueur/master/dist/";
let promesse = null;
const lireFocus = () => (promesse ??= fetch(RAW + "LaHousse-Focus.txt").then((r) => {
  if (!r.ok) throw new Error(r.status);
  return r.text();
}).catch((e) => { promesse = null; throw e; }));

/* Thème */
let scene = null;
const theme = $("#theme"), sombre = () => document.documentElement.dataset.theme === "sombre";
function direTheme() {
  theme.setAttribute("aria-pressed", String(sombre()));
  $('meta[name="theme-color"]').content = sombre() ? "#101815" : "#eef2ed";
  scene?.theme(sombre());
}
theme.addEventListener("click", () => {
  if (sombre()) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = "sombre";
  try { localStorage.setItem("bloqueur-theme", sombre() ? "sombre" : "clair"); } catch {}
  direTheme();
});
direTheme();

/* Le journal des requêtes et la liste blanche du visiteur */
const lignes = [...document.querySelectorAll("#journal li")], boutons = lignes.map((li) => li.querySelector("button"));
const listes = () => ({ focus: $("#avec-focus").checked, complete: $("#avec-complete").checked });
const element = (balise, texte, classe) => { const e = document.createElement(balise); e.textContent = texte; if (classe) e.className = classe; return e; };
const blanche = new Set();
const juger = (nom) => (blanche.has(nom) ? { etat: "passe", autorisee: true } : jugerRequete(nom, listes()));
function ecrireLigne(i, verdict) {
  const { nom } = REQUETES[i], arretee = verdict?.etat === "arretee", permise = blanche.has(nom);
  lignes[i].className = !verdict ? "vol" : arretee ? "stop" : permise ? "permise" : "";
  boutons[i].disabled = !arretee && !permise && jugerRequete(nom, listes()).etat !== "arretee";
  lignes[i].querySelector(".verdict").textContent = !verdict ? "…" : arretee ? "Arrêtée" : permise ? "Autorisée" : "Passe";
}
function ecrireBilan() {
  const total = REQUETES.filter((r) => juger(r.nom).etat === "arretee").length;
  $("#bilan").textContent = total ? `${total} arrêtées sur ${REQUETES.length}` : `Les ${REQUETES.length} requêtes passent`;
}
function relancer() {
  ecrireBilan();
  if (scene) { if (!calme) lignes.forEach((_, i) => ecrireLigne(i, null)); scene.charger(listes(), juger); }
  else REQUETES.forEach((r, i) => ecrireLigne(i, juger(r.nom)));
}
function basculer(i) {
  const { nom } = REQUETES[i];
  if (blanche.has(nom)) blanche.delete(nom); else if (juger(nom).etat === "arretee") blanche.add(nom); else return;
  ecrireBilan();
  if (scene) scene.rejuger(i, juger(nom)); else ecrireLigne(i, juger(nom));
}
for (const c of document.querySelectorAll("fieldset input")) c.addEventListener("change", relancer);

/* Essayer un nom */
let essai = 0;
async function essayer(saisie) {
  const numero = ++essai, sortie = $("#verdict"), nom = lireNom(saisie), l = listes();
  if (!nom) { sortie.replaceChildren(element("p", "Écrivez un nom complet, comme exemple.fr.")); $("#nom").focus(); return; }
  if (!l.focus && !l.complete) { sortie.replaceChildren(element("p", `${nom} passe : aucune liste n’est dans le tamis.`)); scene?.essayer(nom, { etat: "passe" }); return; }
  const avis = [];
  if (l.focus) {
    let regles = focusExtrait, entiere = false;
    sortie.replaceChildren(element("p", "Lecture de LaHousse Focus…"));
    try { regles = lireListe(await lireFocus()); entiere = regles.size > 0; } catch {}
    if (numero !== essai) return;
    avis.push({ liste: "focus", total: entiere ? regles.size : 0, ...jugerFocus(nom, entiere ? regles : focusExtrait, entiere) });
  }
  if (l.complete) avis.push({ liste: "complete", ...jugerComplete(nom) });
  const final = avis.find((a) => a.etat === "arretee") || avis.find((a) => a.etat === "inconnu") || { etat: "passe" };
  scene?.essayer(nom, { ...final, liste: final.etat === "passe" ? undefined : final.liste });
  const titre = element("p", "", `etat ${final.etat}`), marque = final.regle;
  titre.append(element("strong", { arretee: "Arrêtée", passe: "Passe", inconnu: "Pas de réponse" }[final.etat]), " ");
  if (marque) titre.append(nom.slice(0, nom.length - marque.length), element("mark", marque)); else titre.append(nom);
  if (marque) {
    for (const e of document.querySelectorAll(".ex-nom")) e.textContent = nom;
    for (const e of document.querySelectorAll(".ex-regle")) e.textContent = `||${marque}^`;
  }
  sortie.replaceChildren(titre, ...avis.map((a) => {
    const p = element("p", `${NOMS[a.liste]} : `);
    if (a.etat === "arretee") p.append("règle ", element("code", `||${a.regle}^`));
    else if (a.etat === "passe") p.append(a.total ? `aucune de ses ${nf.format(a.total)} règles ne vise ce nom.` : "ce nom n’est pas bloqué (vérifié le 24 décembre 2026).");
    else p.append(a.liste === "focus" ? "la liste n’a pas pu être lue, et l’extrait de cette page ne contient pas ce nom." : "l’extrait de cette page ne contient pas ce nom. La liste entière est trop lourde pour être lue ici.");
    return p;
  }));
}
$("#essai").addEventListener("submit", (e) => { e.preventDefault(); essayer($("#nom").value); });
for (const b of document.querySelectorAll(".idee")) b.addEventListener("click", () => { $("#nom").value = b.textContent; essayer(b.textContent); });

/* La scène, chargée après le texte, et son avancée au fil du défilement */
const etiquette = $("#etiquette"), incliner = $("#incliner"), salle = $("#salle"), poste = $("#scene");
const large = matchMedia("(min-width:941px)");
let reperes = [];
let marges = [[0, 0, 0, 0], [0, 0, 0, 0]];
function mesurer() { // place prise par les panneaux autour de la scène : gauche, droite, haut, bas
  const H = poste.clientHeight, pupitreEl = $(".pupitre");
  // Sur téléphone, le pupitre se cale au bas du premier écran
  pupitreEl.style.marginTop = large.matches ? "" : `${Math.max(230, H - 52 - 14 - pupitreEl.offsetHeight - $("h1").offsetTop - $("h1").offsetHeight - 12)}px`;
  const debut = salle.offsetTop;
  reperes = [...document.querySelectorAll(".etape")].map((e) => e.offsetTop + debut);
  const haut = $("h1").offsetTop + $("h1").offsetHeight, pupitre = H - pupitreEl.offsetTop;
  marges = large.matches ? [[0, $(".journal").offsetWidth + 40, haut, pupitre], [460, 0, 30, 30]] : [[0, 0, haut, pupitre], [0, 0, 10, H * 0.42]];
}
async function monterScene() {
  try {
    const sonde = document.createElement("canvas").getContext("webgl2");
    if (!sonde) throw new Error("WebGL absent");
    sonde.getExtension("WEBGL_lose_context")?.loseContext();
    const [{ creerScene }, { SOURCES }] = await Promise.all([import("./scene.js"), import("./sources.js")]);
    document.documentElement.classList.add("en-3d");
    mesurer();
    const compteur = $("#compteur");
    scene = creerScene(poste, {
      calme,
      retraits: (i) => marges[i],
      surVerdict(p) { if (!p.saisie) ecrireLigne(p.i, p.verdict); },
      surInclinaison(d) { incliner.value = d; },
      surToucher(p) { if (!p.saisie) basculer(p.i); },
      surTotal(n) { compteur.textContent = nf.format(n || 10700668); },
      surSurvol(s) {
        etiquette.hidden = !s;
        if (!s) return;
        const p = s.piece, cle = p ? p.nom + p.etat : "s" + s.source;
        if (etiquette.dataset.cle !== cle) {
          etiquette.dataset.cle = cle;
          if (p) etiquette.replaceChildren(element("strong", p.nom), p.verdict.regle ? `${p.role} · arrêtée par ||${p.verdict.regle}^` : p.role);
          else etiquette.replaceChildren(element("strong", SOURCES[s.source][0]), `${nf.format(SOURCES[s.source][1])} domaines`);
        }
        const moitie = etiquette.offsetWidth / 2 + 6;
        etiquette.style.transform = `translate(${Math.max(moitie, Math.min(poste.clientWidth - moitie, s.x))}px, ${Math.max(80, s.y)}px)`;
      },
    });
    const defiler = () => scene.defiler(reperes.reduce((s, y) => s + Math.max(0, Math.min(1, 1 + (scrollY - y) / poste.clientHeight)), 0));
    addEventListener("scroll", defiler, { passive: true });
    addEventListener("resize", () => { mesurer(); defiler(); });
    defiler();
    scene.theme(sombre());
  } catch { scene = null; document.documentElement.classList.remove("en-3d"); document.documentElement.classList.add("sans-3d"); }
  relancer();
}
requestAnimationFrame(() => setTimeout(monterScene, 0));

$("#recharger").addEventListener("click", () => { blanche.clear(); relancer(); });
$("#vider").addEventListener("click", () => scene?.vider());
incliner.addEventListener("input", () => scene?.incliner(Number(incliner.value)));
boutons.forEach((b, i) => {
  b.addEventListener("click", () => basculer(i));
  for (const e of ["mouseenter", "focus"]) b.addEventListener(e, () => scene?.montrer(i));
  for (const e of ["mouseleave", "blur"]) b.addEventListener(e, () => scene?.montrer(null));
});

/* Chiffres des listes, lus en direct quand on s'en approche */
const taille = (o) => (o >= 1e6 ? `${nf.format(Math.round(o / 1e6))} Mo` : `${nf.format(Math.round(o / 1e3))} ko`);
const chiffre = (fichier, cle, valeur) => { $(`[data-file="${fichier}"] [data-stat="${cle}"]`).textContent = valeur; };
async function lireChiffres() {
  const [focus, resume] = await Promise.allSettled([lireFocus(), fetch(RAW + "Liste.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })]);
  if (focus.status === "fulfilled") {
    chiffre("LaHousse-Focus.txt", "domains", nf.format(lireListe(focus.value).size));
    chiffre("LaHousse-Focus.txt", "size", taille(new Blob([focus.value]).size));
  }
  if (resume.status !== "fulfilled") return;
  const r = resume.value;
  chiffre("Liste.txt", "domains", nf.format(r.domaines));
  chiffre("Liste.txt", "size", taille(r.octets));
  $("#fraicheur").textContent = `Liste complète mise à jour le ${df.format(new Date(r.genere_le))}`
    + (r.ajoutes === null ? "." : `. Depuis la version précédente : +${nf.format(r.ajoutes)} et −${nf.format(r.retires)} règles.`);
}
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); lireChiffres(); } }, { rootMargin: "150px" }).observe($("#listes"));

/* Fichier hosts : Focus est au format AdGuard, que le système ne lit pas. On la convertit ici. */
const hosts = $("#hosts-download");
hosts.addEventListener("click", async () => {
  const etat = $("#hosts-status");
  hosts.disabled = true;
  etat.textContent = "Préparation…";
  try {
    const noms = [...lireListe(await lireFocus())];
    if (!noms.length) throw new Error("liste vide");
    const texte = "# LaHousse Focus, format hosts : https://jul1n.github.io/bloqueur/\n" + noms.map((d) => `0.0.0.0 ${d}\n`).join("");
    const url = URL.createObjectURL(new Blob([texte], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "hosts-lahousse-focus.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    etat.textContent = `${nf.format(noms.length)} domaines enregistrés.`;
  } catch { etat.textContent = "La liste n’a pas pu être lue. Réessayez dans un moment."; }
  hosts.disabled = false;
});

/* Copier l'adresse */
for (const b of document.querySelectorAll(".url-row .copy")) b.addEventListener("click", async () => {
  const champ = b.parentElement.querySelector("input");
  try { await navigator.clipboard.writeText(champ.value); } catch { champ.select(); document.execCommand("copy"); }
  b.textContent = "Copié ✓";
  setTimeout(() => { b.textContent = "Copier"; }, 1800);
});
for (const champ of document.querySelectorAll(".url-row input")) champ.addEventListener("focus", () => champ.select());

/* Onglets d'installation (clavier : flèches gauche et droite) */
const onglets = [...document.querySelectorAll('[role="tab"]')];
function choisir(onglet, viser = true) {
  for (const t of onglets) {
    const actif = t === onglet;
    t.setAttribute("aria-selected", String(actif));
    t.tabIndex = actif ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !actif;
  }
  if (viser) onglet.focus();
}
choisir(onglets[0], false);
onglets.forEach((t, i) => {
  t.addEventListener("click", () => choisir(t));
  t.addEventListener("keydown", (e) => {
    const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (pas) choisir(onglets[(i + pas + onglets.length) % onglets.length]);
  });
});
