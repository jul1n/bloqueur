// Une seule scène, que le défilement parcourt de haut en bas :
//   0     le tamis : des noms tombent, les listes arrêtent ceux qu'une règle vise ;
//   1 à 3 la loupe : comment une règle « ||domaine^ » reconnaît un nom ;
//   4 à 6 les sources : leur vrai volume, réuni puis réduit.
// Les verdicts viennent de regles.js, les volumes de sources.js ; ici, on ne fait que montrer.
import * as T from "./vendor/three.module.min.js";
import { REQUETES } from "./regles.js";
import { SOURCES } from "./sources.js";

const VERT = "#1c6b4c", ROUGE = "#bf3a17", ENCRE = "#14201c", BLEU = "#2a669b", BLANC = "#fdfefb";
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
const G = 19, RAYON = 4.3, Y_LOUPE = -14, Y_SOURCES = -31;
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const largeur = (nom) => nom.length * 0.092 + 0.3;

// Rangées de noms : sur le tamis (ceux qui peuvent y rester), puis sur le plateau de réception (tous).
function ranger(rangees, z0, pas) {
  const places = {};
  rangees.forEach((noms, r) => {
    let x = -(noms.reduce((s, n) => s + largeur(n), 0) + 0.18 * (noms.length - 1)) / 2;
    for (const n of noms) { places[n] = [x + largeur(n) / 2, z0 + r * pas]; x += largeur(n) + 0.18; }
  });
  return places;
}
const SUR_TAMIS = ranger([["securepubads.g.doubleclick.net", "xiti.com"], ["www.google-analytics.com", "cdn.taboola.com", "static.hotjar.com"], ["aax.amazon-adsystem.com", "connect.facebook.net", "static.criteo.net"], ["ib.adnxs.com", "sb.scorecardresearch.com"]], -2.35, 1.5);
const SUR_PLATEAU = ranger([["securepubads.g.doubleclick.net", "xiti.com", "fr.wikipedia.org", "meteofrance.com"], ["www.google-analytics.com", "www.service-public.fr", "cdn.taboola.com", "static.hotjar.com"], ["aax.amazon-adsystem.com", "fonts.gstatic.com", "connect.facebook.net", "static.criteo.net"], ["i.ytimg.com", "ib.adnxs.com", "sb.scorecardresearch.com", "www.radiofrance.fr"]], -1, 1.2);

function toile(l, h, dessiner) {
  const c = document.createElement("canvas");
  c.width = Math.round(l); c.height = Math.round(h);
  dessiner(c.getContext("2d"), c.width, c.height);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const texteCentre = (g, l, h, texte, taille, couleur) => { g.font = `600 ${taille}px ${MONO}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = couleur; g.fillText(texte, l / 2, h * 0.53, l * 0.94); };

// Une étiquette : un nom sur une plaquette, dont la couleur suit le verdict.
const TEINTES = { route: [BLANC, ENCRE, "#9aa69e"], arretee: [ROUGE, "#fff", "#8f2a0f"], passe: [BLANC, VERT, VERT], inconnu: [BLEU, "#fff", "#1d4b74"] };
class Etiquette {
  constructor(nom, l, h, epaisseur = 0.16, taille = 0) {
    this.nom = nom; this.taille = taille; this.l = l; this.h = h; this.faces = {};
    this.cote = mat("#9aa69e"); this.face = mat("#ffffff", { roughness: 0.55, emissive: "#ffffff", emissiveIntensity: 0.3 });
    this.g = new T.Mesh(new T.BoxGeometry(l, h, epaisseur), [this.cote, this.cote, this.cote, this.cote, this.face, this.face]);
    this.g.castShadow = true;
    this.teinter("route");
  }
  teinter(etat) {
    if (this.etatTeinte === etat) return;
    this.etatTeinte = etat;
    const [fond, encre, cote] = TEINTES[etat];
    this.faces[etat] ??= toile(this.l * 190, this.h * 190, (g, l, h) => {
      g.fillStyle = fond; g.fillRect(0, 0, l, h);
      g.fillStyle = cote; g.fillRect(0, h * 0.88, l, h);
      texteCentre(g, l, h * 0.92, this.nom, this.taille || Math.min(h * 0.42, (l * 0.9) / (this.nom.length * 0.56)), encre);
    });
    this.face.map = this.face.emissiveMap = this.faces[etat]; this.face.needsUpdate = true; this.cote.color.set(cote);
  }
  jeter() { this.g.removeFromParent(); this.g.geometry.dispose(); this.cote.dispose(); this.face.dispose(); for (const t of Object.values(this.faces)) t.dispose(); }
}

export function creerScene(hote, { calme, retraits, surSurvol, surTotal, surInclinaison, surVerdict, surToucher }) {
  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap;
  const c = rendu.domElement;
  hote.append(c);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 1, 160);
  const ciel = new T.HemisphereLight("#ffffff", "#c4d0c8", 2.2), soleil = new T.DirectionalLight("#ffffff", 2.1);
  soleil.castShadow = true; soleil.shadow.mapSize.set(1536, 1536);
  Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 });
  soleil.shadow.radius = 4; soleil.shadow.bias = -0.0008; soleil.shadow.normalBias = 0.03;
  scene.add(ciel, soleil, soleil.target);

  /* ---------- Étape 0 : le tamis et le plateau de réception ---------- */
  const bord = mat("#b9c4bb"), dessus = mat("#ffffff", { map: toile(1800, 1160, (g, l, h) => {
    g.fillStyle = "#e6ece6"; g.fillRect(0, 0, l, h);
    g.strokeStyle = "#cbd5cc"; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= l; x += 58) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y <= h; y += 58) { g.moveTo(0, y); g.lineTo(l, y); } g.stroke();
    g.fillStyle = "#4a5a52"; g.font = `600 40px ${MONO}`; g.fillText("ce que vos appareils reçoivent", 40, h - 34);
  }) });
  const plateau = new T.Mesh(new T.BoxGeometry(9.3, 0.25, 6), [bord, bord, dessus, bord, bord, bord]);
  plateau.position.set(0, -0.125, 0.75); plateau.receiveShadow = true;
  scene.add(plateau);

  function tamis(nom, couleur, pas) {
    const g = new T.Group(), H = 0.66;
    const bande = toile(1024, 112, (x, l, h) => { x.fillStyle = couleur; x.fillRect(0, 0, l, h); x.fillStyle = "#fff"; x.font = `700 62px ${MONO}`; x.textBaseline = "middle"; x.fillText(nom, 30, h * 0.54); });
    bande.wrapS = T.RepeatWrapping; bande.repeat.x = 5;
    const paroi = new T.Mesh(new T.CylinderGeometry(RAYON + 0.12, RAYON + 0.12, H, 96, 1, true), mat("#ffffff", { map: bande, roughness: 0.5 }));
    const dedans = new T.Mesh(new T.CylinderGeometry(RAYON, RAYON, H, 96, 1, true), mat(couleur, { side: T.BackSide }));
    const levre = new T.Mesh(new T.RingGeometry(RAYON, RAYON + 0.12, 96), mat(couleur));
    levre.rotation.x = -Math.PI / 2; levre.position.y = H / 2;
    const barre = new T.Mesh(new T.BoxGeometry(RAYON * 2, 0.1, 0.34), mat(couleur)); // la barre du signe ⊘
    barre.rotation.y = Math.PI / 4; barre.position.y = -0.27;
    paroi.castShadow = barre.castShadow = true;
    const n = Math.floor((RAYON - 0.02) / pas), fils = new T.InstancedMesh(new T.BoxGeometry(1, 0.03, 0.03), mat("#87938b", { metalness: 0.3, roughness: 0.45 }), (2 * n + 1) * 2);
    const m = new T.Matrix4(), q = new T.Quaternion(), quart = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
    let k = 0;
    for (let i = -n; i <= n; i++) {
      const d = i * pas, long = 2 * Math.sqrt(RAYON * RAYON - d * d);
      fils.setMatrixAt(k++, m.compose(new T.Vector3(0, 0, d), q, new T.Vector3(long, 1, 1)));
      fils.setMatrixAt(k++, m.compose(new T.Vector3(d, 0, 0), quart, new T.Vector3(long, 1, 1)));
    }
    fils.position.y = -0.16; fils.castShadow = pas > 0.3;
    g.add(paroi, dedans, levre, barre, fils); g.visible = false; scene.add(g);
    return { g, fils, couleur, actif: false, y: 4, cibleY: 4, x: -16, cibleX: -16, saut: 0, vs: 0 };
  }
  const tamisDe = { focus: tamis("LaHousse Focus", VERT, 0.52), complete: tamis("Liste complète", BLEU, 0.24) };
  const actifs = () => Object.values(tamisDe).filter((x) => x.actif).sort((a, b) => b.cibleY - a.cibleY);

  const pieces = REQUETES.map((r, i) => {
    const e = new Etiquette(r.nom, largeur(r.nom), 0.62);
    const p = { ...r, i, e, g: e.g, demi: 0.31, etat: "attente", surPlateau: SUR_PLATEAU[r.nom], surTamis: SUR_TAMIS[r.nom] || [((i * 1.7) % 5) - 2.5, ((i * 1.3) % 3) - 1.5] };
    p.g.userData.piece = p; p.g.visible = false; scene.add(p.g);
    return p;
  });
  let saisie = null;

  const ondes = Array.from({ length: 10 }, () => {
    const m = new T.Mesh(new T.RingGeometry(0.88, 1, 48), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
    return { m, t: 1 };
  });
  let prochaine = 0;
  function onde(x, y, z, couleur) {
    if (calme) return;
    const o = ondes[prochaine++ % ondes.length];
    o.t = 0; o.m.position.set(x, y, z); o.m.material.color.set(couleur); o.m.visible = true;
  }

  function surLeTamis(p) {
    p.arret.g.add(p.g);
    p.g.position.set(p.surTamis[0], -0.14 + p.demi, p.surTamis[1]); p.g.rotation.set(0, 0, 0); p.g.scale.setScalar(1);
    p.base = p.g.position.y; p.etat = "tamis"; p.glisse = 0; p.vy = 0; p.saut = 0;
  }
  function surLePlateau(p) {
    p.g.position.set(p.surPlateau[0], p.demi, p.surPlateau[1]); p.g.scale.setScalar(1);
    p.base = p.demi; p.etat = "plateau"; p.vy = 0; p.saut = 0;
  }
  function verdictRendu(p) { p.e.teinter(p.verdict.etat); surVerdict(p); }
  function lancer(p, verdict, delai, depuis = 12.5) {
    p.verdict = verdict; p.arret = verdict.liste ? tamisDe[verdict.liste] : null;
    scene.add(p.g);
    p.e.teinter("route"); p.vy = -3; p.saut = 0; p.glisse = 0; p.delai = delai; p.etat = "attente"; p.touches = new Set();
    p.reste = actifs().filter((x) => x.cibleY < depuis && (!p.arret || x.cibleY > p.arret.cibleY));
    p.g.rotation.set(0, 0, 0); p.g.scale.setScalar(1); p.g.position.set(p.surTamis[0], depuis, p.surTamis[1]); p.g.visible = false;
    if (!calme) return;
    p.g.visible = true;
    if (verdict.etat === "arretee") surLeTamis(p);
    else if (verdict.etat === "inconnu") { p.g.position.y = p.arret.cibleY + 1.6; p.etat = "suspendu"; }
    else surLePlateau(p);
    verdictRendu(p);
  }

  function avancer(p, dt) {
    if (p.etat === "attente") { p.delai -= dt; if (p.delai > 0) return true; p.g.visible = true; p.etat = "chute"; }
    const o = p.g.position;
    if (p.etat === "chute") {
      p.vy = Math.max(p.vy - G * dt, -11); o.y += p.vy * dt;
      let etire = 0;
      for (const x of p.reste) etire = Math.max(etire, 1 - Math.abs(o.y - x.g.position.y) / 1);
      p.g.scale.set(1 - 0.7 * etire, 1 + 0.7 * etire, 1);
      const touche = p.reste.find((x) => !p.touches.has(x) && o.y < x.g.position.y);
      if (touche) { p.touches.add(touche); onde(o.x, touche.g.position.y, o.z, touche.couleur); touche.vs -= 0.5; p.vy *= 0.5; }
      p.reste = p.reste.filter((x) => o.y > x.g.position.y - 1);
      if (p.reste.length) return true;
      if (p.arret) {
        const plan = p.arret.g.position.y + (p.verdict.etat === "inconnu" ? 1.6 : -0.14 + o.x * Math.sin(penche));
        if (o.y - p.demi < plan) {
          if (p.verdict.etat === "inconnu") { o.y = plan + p.demi; p.etat = "suspendu"; }
          else { onde(o.x, plan + 0.1, o.z, ROUGE); surLeTamis(p); p.vy = 3.2; p.arret.vs -= 1.5; }
          verdictRendu(p);
        }
        return true;
      }
      const k = Math.min(1, dt * 8);
      o.x += (p.surPlateau[0] - o.x) * k; o.z += (p.surPlateau[1] - o.z) * k;
      if (o.y < p.demi) { onde(p.surPlateau[0], 0.03, p.surPlateau[1], VERT); surLePlateau(p); p.vy = 2.2; verdictRendu(p); }
      return true;
    }
    if (p.etat === "tamis" || p.etat === "plateau") {
      let bouge = false;
      if (p.vy || p.saut) { p.vy -= G * dt; p.saut += p.vy * dt; if (p.saut <= 0) { p.saut = 0; p.vy = p.vy < -1.4 ? -p.vy * 0.36 : 0; } o.y = p.base + p.saut; bouge = true; }
      if (p.etat === "tamis" && !p.vy && (Math.abs(penche) > 0.2 || p.glisse)) {
        bouge = true;
        if (Math.abs(penche) > 0.2) p.glisse -= Math.sin(penche) * 15 * dt; else { p.glisse *= 0.86; if (Math.abs(p.glisse) < 0.05) p.glisse = 0; }
        o.x += p.glisse * dt;
        if (Math.hypot(o.x, o.z) > RAYON - 0.3 && Math.sign(o.x) === Math.sign(p.glisse)) {
          if (Math.abs(penche) > 0.2) { scene.attach(p.g); p.etat = "dehors"; p.vx = Math.sign(p.glisse) * 4.6; p.vy = 3.6; }
          else { o.x -= p.glisse * dt; p.glisse = 0; }
        }
      }
      return bouge;
    }
    if (p.etat === "dehors") {
      p.vy -= G * dt; o.y += p.vy * dt; o.x += p.vx * dt; p.g.rotation.z -= p.vx * dt * 0.7;
      if (o.y < 0.6) p.g.scale.multiplyScalar(Math.max(0, 1 - dt * 7));
      if (o.y < -3) { p.g.visible = false; p.etat = "parti"; }
      return true;
    }
    return false;
  }

  /* ---------- Étapes 1 à 3 : la loupe ---------- */
  const loupe = new T.Group(); loupe.position.y = Y_LOUPE; scene.add(loupe);
  let blocs = [], socle = null, reconnu = null;
  function monterLoupe(nom, regle) {
    for (const b of blocs) b.jeter(); socle?.jeter(); loupe.clear();
    const parties = nom.split("."), garde = regle.split(".").length, tete = parties.slice(0, parties.length - garde);
    const pas = Math.min(0.3, 8.2 / (nom.length + 3));
    const total = nom.length * pas; let x = -total / 2;
    blocs = [...tete.map((t) => t + "."), regle].map((t, i, tous) => {
      const e = new Etiquette(t, t.length * pas + (i === tous.length - 1 ? 0.12 : -0.05), 0.95, 0.5, pas * 300);
      e.x = x + (t.length * pas) / 2; x += t.length * pas; loupe.add(e.g); return e;
    });
    reconnu = blocs.at(-1);
    const texte = `||${regle}^`, l = (texte.length + 0.6) * pas + 0.5;
    socle = new Etiquette(texte, l, 1.05, 1.5, pas * 300); socle.teinter("passe");
    socle.g.position.set(reconnu.x, -2.1, 0); socle.g.receiveShadow = true; loupe.add(socle.g);
    poserLoupe();
  }
  function poserLoupe() {
    if (!reconnu) return;
    const n = blocs.length - 1;
    for (const [i, b] of blocs.entries()) {
      if (b === reconnu) continue;
      const t = doux((avancee - 1.15 - (i / Math.max(1, n)) * 1.2) / 0.55);
      b.g.position.set(b.x - t * 1.4, 1.2 + t * 3.4, t * 1.2); b.g.rotation.set(-t * 0.9, t * 0.5, t * 0.7);
      b.g.scale.setScalar(Math.max(0.001, 1 - t)); b.g.visible = t < 0.995;
    }
    loupe.position.x = -reconnu.x * doux((avancee - 1.4) / 1.2);
    const chute = doux((avancee - 2.35) / 0.45);
    reconnu.g.position.set(reconnu.x, 1.2 - chute * 2.3, 0);
    reconnu.teinter(chute > 0.96 ? "arretee" : "route"); socle.teinter(chute > 0.96 ? "arretee" : "passe");
  }

  /* ---------- Étapes 4 à 6 : les sources, à l'échelle ---------- */
  const usine = new T.Group(); usine.position.y = Y_SOURCES; scene.add(usine);
  const LUES = SOURCES.reduce((s, [, n]) => s + n, 0), UNIQUES = 4518087, PUBLIEES = 3492894, FOCUS = 4330;
  const COTE = 0.72, PAS = 0.94, UNITE = 6.4 / SOURCES[0][1] * COTE * COTE; // volume d'un domaine
  const PILE = 3.2, hautPile = (n) => (n * UNITE) / (PILE * PILE);
  const socleUsine = new T.Mesh(new T.BoxGeometry(12, 0.2, 8.4), mat("#dde4dc")); socleUsine.position.y = -0.1; socleUsine.receiveShadow = true;
  const barres = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat("#ffffff"), SOURCES.length);
  barres.castShadow = barres.receiveShadow = true; barres.frustumCulled = false;
  const casiers = SOURCES.map((_, i) => [((i % 12) - 5.5) * PAS, (Math.floor(i / 12) - 3.5) * PAS]);
  const pile = new T.Mesh(new T.BoxGeometry(PILE, 1, PILE).translate(0, 0.5, 0), mat(BLEU)); pile.castShadow = true;
  const cadre = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(PILE, 1, PILE).translate(0, 0.5, 0)), new T.LineBasicMaterial({ color: ROUGE }));
  const cote = Math.cbrt(FOCUS * UNITE), cube = new T.Mesh(new T.BoxGeometry(cote, cote, cote).translate(0, cote / 2, 0), mat(VERT));
  cube.position.set(2.15, 0, 1.5); cube.castShadow = true;
  usine.add(socleUsine, barres, pile, cadre, cube);
  let source = null;
  const couleurBarre = new T.Color();
  function poserUsine() {
    const leve = calme ? 1 : doux((avancee - 3.2) / 0.75), m = new T.Matrix4(); let fondu = 0;
    SOURCES.forEach(([, n], i) => {
      const t = doux((avancee - 4.08 - (i / SOURCES.length) * 0.22) / 0.34), [x, z] = casiers[i];
      fondu += n * t;
      const h = Math.max(0.03, (n * UNITE) / (COTE * COTE)) * leve * (1 - t), s = COTE * (1 - 0.6 * t);
      barres.setMatrixAt(i, m.makeScale(s, Math.max(h, 0.001), s).setPosition(x * (1 - t), 0, z * (1 - t)));
      barres.setColorAt(i, couleurBarre.set(source === i ? ROUGE : i % 2 ? "#5f93bd" : "#79a6c9"));
    });
    barres.instanceMatrix.needsUpdate = barres.instanceColor.needsUpdate = true; barres.boundingSphere = null;
    const tri = doux((avancee - 4.68) / 0.3), parents = doux((avancee - 5.1) / 0.7);
    barres.visible = fondu < LUES * 0.999;
    const n = fondu - tri * (LUES - UNIQUES) - parents * (UNIQUES - PUBLIEES);
    pile.visible = cadre.visible = fondu > 0;
    pile.scale.y = Math.max(0.001, hautPile(n)); cadre.scale.y = Math.max(0.001, hautPile(fondu));
    cube.visible = parents > 0; cube.scale.setScalar(Math.max(0.001, parents));
    return Math.round(n);
  }

  /* ---------- Caméra : une vue par étape, mêlées selon le défilement ---------- */
  // [hauteur visée, distance, élévation, tour, largeur à montrer]
  const VUES = [
    [2.75, 20.5, 0.46, 0, 10], [Y_LOUPE - 0.4, 17, 0.1, -0.25, 11.5], [Y_LOUPE + 0.2, 17, 0.16, 0.22, 10.5], [Y_LOUPE - 1.4, 14, 0.3, -0.16, 9.5],
    [Y_SOURCES + 2.1, 30, 0.55, 0.42, 16], [Y_SOURCES + 1.7, 17, 0.34, 0.95, 7.5], [Y_SOURCES + 1.4, 15, 0.36, 0.42, 7],
  ];
  let avancee = 0, cibleAvancee = 0, tour = 0, cibleTour = 0, penche = 0, ciblePenche = 0, deux = 0, vidage = 0, effacement = 0, apres = null;
  let visible = true, boucle = 0, avant = 0, pointeX = 0, ciblePointe = 0;
  const vers = (a, b, k) => (Math.abs(b - a) < 0.0008 ? b : a + (b - a) * k), v = new T.Vector3();

  function placerCamera() {
    const i = Math.min(5, Math.floor(avancee)), t = doux((avancee - i - 0.12) / 0.76), A = i ? VUES[i] : VUES[0].map((x, j) => x + deux * [1.1, 6, 0, 0, 1][j]), B = VUES[i + 1];
    const [y, d, el, az, large] = A.map((a, j) => a + (B[j] - a) * t);
    const L = hote.clientWidth, H = hote.clientHeight, ra = retraits(0), rb = retraits(1), s = i ? 1 : t;
    const [g, dr, h, b] = ra.map((a, j) => a + (rb[j] - a) * s); // place prise par les panneaux : gauche, droite, haut, bas
    const utile = Math.max(160, L - g - dr), utileH = Math.max(200, H - h - b);
    const tan = 2 * Math.tan(Math.PI / 12), r = Math.max(d * (H / utileH) * 0.8, (large * H) / (tan * utile));
    const a = az + tour + pointeX * 0.1;
    camera.position.set(Math.sin(a) * Math.cos(el) * r, y + Math.sin(el) * r, Math.cos(a) * Math.cos(el) * r);
    camera.lookAt(0, y, 0);
    camera.setViewOffset(L, H, (dr - g) / 2, (b - h) / 2, L, H);
    soleil.target.position.set(0, y, 0); soleil.position.set(-4, y + 13, 7);
  }

  function reveiller() { if (!boucle && visible && !document.hidden) { avant = performance.now(); boucle = requestAnimationFrame(image); } }
  let choix = null; // { piece } ou { source }
  function image(t) {
    boucle = 0;
    const dt = Math.min(0.034, Math.max(0.001, (t - avant) / 1000)); avant = t;
    const k = calme ? 1 : 1 - Math.exp(-dt * 8), signe = () => [avancee, tour, penche, pointeX].join();
    const ancien = signe(); let bouge = false;
    if (vidage > 0) { vidage -= dt; bouge = true; if (vidage <= 0) { ciblePenche = 0; surInclinaison(0); } }
    avancee = vers(avancee, cibleAvancee, calme ? 1 : k * 1.4); tour = vers(tour, cibleTour, k); penche = vers(penche, ciblePenche, k); pointeX = vers(pointeX, ciblePointe, k * 0.6);
    const auTamis = avancee < 1, d2 = deux;
    deux = vers(deux, tamisDe.focus.actif && tamisDe.complete.actif ? 1 : 0, k); if (deux !== d2) bouge = true;
    for (const x of Object.values(tamisDe)) {
      const a = x.x, b = x.y;
      x.x = vers(x.x, x.cibleX, k * 0.8); x.y = vers(x.y, x.cibleY, k);
      x.vs += (-x.saut * 260 - x.vs * 10) * dt; x.saut += x.vs * dt;
      if (Math.abs(x.saut) < 0.002 && Math.abs(x.vs) < 0.04) x.saut = x.vs = 0; else bouge = true;
      x.g.position.set(x.x, x.y + x.saut, 0); x.g.rotation.z = penche; x.g.visible = auTamis && x.x > -15.9;
      if (a !== x.x || b !== x.y) bouge = true;
    }
    if (effacement > 0) {
      effacement -= dt; bouge = true;
      for (const p of pieces) if (p.g.visible) p.g.scale.setScalar(Math.max(0.001, effacement / 0.22));
      if (effacement <= 0) { const f = apres; apres = null; f(); }
    } else for (const p of saisie ? [...pieces, saisie] : pieces) if (avancer(p, dt)) bouge = true;
    for (const o of ondes) if (o.t < 1) { o.t = Math.min(1, o.t + dt * 1.9); o.m.scale.setScalar(0.3 + o.t * 1.4); o.m.material.opacity = 0.7 * (1 - o.t); o.m.visible = o.t < 1; bouge = true; }
    plateau.visible = auTamis; loupe.visible = avancee > 0.05 && avancee < 4; usine.visible = avancee > 3;
    if (loupe.visible) poserLoupe();
    if (usine.visible) surTotal(poserUsine());
    placerCamera(); rendu.render(scene, camera);
    surSurvol(situer());
    if (bouge || ancien !== signe() || cibleAvancee !== avancee) reveiller();
  }
  function situer() {
    if (choix?.piece && choix.piece.g.visible && avancee < 0.6) { choix.piece.g.getWorldPosition(v); v.y += choix.piece.demi; }
    else if (choix && choix.source !== undefined && avancee > 3.6 && avancee < 4.3) { const [x, z] = casiers[choix.source]; v.set(x, Y_SOURCES + (SOURCES[choix.source][1] * UNITE) / (COTE * COTE), z); }
    else return null;
    v.project(camera);
    return { ...choix, x: ((v.x + 1) / 2) * hote.clientWidth, y: ((1 - v.y) / 2) * hote.clientHeight };
  }

  /* ---------- Gestes : l'horizontale tourne la vue, la verticale (souris) incline le tamis ---------- */
  const sonde = new T.Raycaster(), souris = new T.Vector2();
  let prise = null, traine = false;
  function sousLeDoigt(e) {
    const r = c.getBoundingClientRect();
    souris.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    sonde.setFromCamera(souris, camera);
    if (avancee < 0.6) { const p = sonde.intersectObjects(pieces.filter((x) => x.g.visible).map((x) => x.g), false)[0]; return p ? { piece: p.object.userData.piece } : null; }
    if (avancee > 3.6 && avancee < 4.3) { const s = sonde.intersectObject(barres)[0]; return s ? { source: s.instanceId } : null; }
    return null;
  }
  function choisir(x) { choix = x; const s = x?.source ?? null; if (s !== source) source = s; reveiller(); }
  c.addEventListener("pointerdown", (e) => { traine = false; prise = { x: e.clientX, y: e.clientY, tour: cibleTour, penche: ciblePenche }; });
  addEventListener("pointermove", (e) => {
    if (!visible) return;
    if (prise && e.buttons) {
      const dx = e.clientX - prise.x, dy = e.clientY - prise.y;
      if (!traine && Math.hypot(dx, dy) > 6) { traine = true; c.setPointerCapture(e.pointerId); choisir(null); }
      if (traine) {
        cibleTour = borne(prise.tour + dx * 0.006, -1.3, 1.3);
        if (e.pointerType === "mouse" && avancee < 0.6 && Math.abs(dy) > 12) { vidage = 0; ciblePenche = borne(prise.penche - (dy - Math.sign(dy) * 12) * 0.004, -0.6, 0.6); surInclinaison(Math.round((ciblePenche * 180) / Math.PI)); }
        reveiller();
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    if (!calme) ciblePointe = (e.clientX / innerWidth) * 2 - 1;
    if (e.target === c) { const x = sousLeDoigt(e); c.style.cursor = x ? "pointer" : "grab"; choisir(x); }
    reveiller();
  });
  c.addEventListener("click", (e) => { if (traine) return; const x = sousLeDoigt(e); choisir(x); if (x?.piece) surToucher(x.piece); });
  const lacher = () => { prise = null; };
  addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
  c.addEventListener("pointerleave", (e) => { if (!prise && e.pointerType === "mouse") choisir(null); });

  new ResizeObserver(() => {
    const l = hote.clientWidth, h = hote.clientHeight;
    if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h; camera.updateProjectionMatrix(); reveiller();
  }).observe(hote);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; reveiller(); }).observe(hote);
  document.addEventListener("visibilitychange", reveiller);

  function placerTamis(listes) {
    const deux = listes.focus && listes.complete;
    for (const [nom, x] of Object.entries(tamisDe)) {
      x.actif = Boolean(listes[nom]); x.cibleX = x.actif ? 0 : -16;
      if (x.actif) { x.cibleY = deux ? (nom === "focus" ? 6 : 3.3) : 4.1; if (!x.g.visible) x.y = x.cibleY; }
      if (calme) { x.x = x.cibleX; x.y = x.cibleY; x.g.position.set(x.x, x.y, 0); }
    }
  }
  const retirerSaisie = () => { saisie?.e.jeter(); saisie = null; };
  monterLoupe("googleads.g.doubleclick.net", "doubleclick.net");

  return {
    charger(listes, juger) {
      placerTamis(listes); retirerSaisie();
      const partir = () => pieces.forEach((p, i) => lancer(p, juger(p.nom), 0.1 + i * 0.13));
      if (!calme && pieces.some((p) => p.g.visible)) { apres = partir; effacement = 0.22; } else { effacement = 0; partir(); }
      reveiller();
    },
    // Liste blanche : le nom quitte le tamis et tombe ; retiré de la liste blanche, il repart d'en haut.
    rejuger(i, verdict) {
      const p = pieces[i]; let depuis = 12.5;
      if (p.etat === "tamis" && verdict.etat === "passe") { p.g.getWorldPosition(v); depuis = p.arret.cibleY - 0.2; }
      lancer(p, verdict, 0, depuis); reveiller();
    },
    essayer(nom, verdict) {
      retirerSaisie();
      const l = borne(nom.length * 0.17 + 0.6, 2.6, 6.4), e = new Etiquette(nom, l, 1.05);
      saisie = { nom, saisie: true, e, g: e.g, demi: 0.525, surTamis: [0, 2.75], surPlateau: [0, 4.1] };
      lancer(saisie, verdict, 0);
      if (verdict.regle) monterLoupe(nom, verdict.regle);
      reveiller();
    },
    incliner(degres) { vidage = 0; ciblePenche = (degres * Math.PI) / 180; reveiller(); },
    vider() {
      if (calme) { for (const p of [...pieces, saisie]) if (p?.etat === "tamis") { p.g.visible = false; p.etat = "parti"; } }
      else { ciblePenche = -0.55; vidage = 1.5; }
      reveiller();
    },
    montrer(i) { choisir(i === null ? null : { piece: pieces[i] }); },
    defiler(x) { cibleAvancee = calme ? Math.round(x) : x; if (Math.abs(x - avancee) > 0.12 && !prise) cibleTour = 0; reveiller(); },
    theme(sombre) {
      ciel.intensity = sombre ? 1.5 : 2.2; soleil.intensity = sombre ? 1.9 : 2.1;
      for (const x of Object.values(tamisDe)) x.fils.material.color.set(sombre ? "#aebbb2" : "#87938b");
      reveiller();
    },
  };
}
