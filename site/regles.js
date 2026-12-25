// Règles réelles, pour essayer un nom sur la page.
// - Focus : cet extrait sert à l'échantillon de la page. Pour un nom saisi, la liste entière est lue sur GitHub.
// - Complète : 3,5 millions de règles, que GitHub ne laisse pas lire depuis une page web. Extrait d'une
//   liste générée le 24 décembre 2026 par bloqueur.py, et protections de config/ (jamais bloquées).
const REGLES_FOCUS = `aax.amazon-adsystem.com analytics.tiktok.com api.segment.io app-measurement.com bing.com browser-intake-datadoghq.com cdn.cookielaw.org cloudflare-dns.com connect.facebook.net disqus.com dns.google doubleclick.net firebaselogging-pa.googleapis.com fls-na.amazon.com getpocket.com goatcounter.com googleads.g.doubleclick.net graph.facebook.com ib.adnxs.com id5-sync.com ipapi.co lemonde.fr pagead2.googlesyndication.com px.ads.linkedin.com s.youtube.com sb.scorecardresearch.com sc-static.net sdk.privacy-center.org securepubads.g.doubleclick.net segment.com self.events.data.microsoft.com sentry.io static.ads-twitter.com static.cloudflareinsights.com static.hotjar.com tr.snapchat.com unpkg.com weather.com www.google-analytics.com www.googletagmanager.com`.split(" ");
const REGLES_COMPLETE = `163.com 247realmedia.com 2cnt.net 2mdn.net 2o7.net 302br.net 360safe.com 3lift.com 51yes.com 7eer.net abtasty.com actonsoftware.com adcolony.com addthis.com addtoany.com adeventtracker.spotify.com adform.net adglare.net adj.st adjust.com adk2.co adlightning.com admarketplace.net adnxs.com adobe.com adpredictive.net adreactor.com adroll.com ads-twitter.com ads.linkedin.com ads.pinterest.com ads.reddit.com ads.roku.com ads.tiktok.com ads.youtube.com adsafeprotected.com adservice.google.com adsl.net.t-com.hr adsrvr.org adsservingtwig.xyz adsterra.com adtdp.com adtelligent.com advertising.com affex.org agkn.com akamai.net akstat.io amazon-adsystem.com amplitude.com analytics.google.com analytics.tiktok.com analytics.twitter.com app-measurement.com appdynamics.com applovin.com appnexus.com apponic.com appsflyer.com apptimize.com atinternet.com backtrace.io batch.com bezeqint.net bidswitch.net bing.com bluekai.com branch.io braze.eu brightedge.com broadband.hu browser-intake-datadoghq.com bugsnag.com bumlam.com c3metrics.com cableonline.com.mx casalemedia.com cdn.cookielaw.org chartbeat.com chartbeat.net chartboost.com civpro.co.za clarity.ms clickbank.net clickfunnels.com clicktale.net cloudflare-dns.com cloudflareinsights.com clrstm.com com.br comcast.net commander1.com connect.facebook.net contentsquare.net contextweb.com crashlytics.com crazyegg.com criteo.com criteo.net crwdcntrl.net cust.tele2.se data.microsoft.com datadoghq.com demdex.net device-metrics-us.amazon.com didomi.io dig.bdurl.net disqus.com doubleclick.net doubleverify.com douyincdn.com drift.com dsl.telesp.net.br duo.carnet.hr eloqua.com emltrk.com ensighten.com eulerian.net events.reddit.com everesttech.net exoclick.com fbsbx.com fibernet.hu fiksu.com firebaselogging-pa.googleapis.com flashtalking.com fls-na.amazon.com flurry.com footprintdns.com fullstory.com getpocket.com getui.com go2cloud.org goatcounter.com google-analytics.com googleadservices.com googlesyndication.com googletagmanager.com googletagservices.com graph.facebook.com gumgum.com heapanalytics.com heyzap.com hicloud.com hitbox.com hotjar.com hotjar.io hoverr.media hs-analytics.net hs-scripts.com hsforms.com hubspot.com hullapp.io iasds01.com id5-sync.com igodigital.com imrworldwide.com indexww.com infogix.com infusionsoft.com inmobi.com inmobicdn.net insightexpressai.com intellimize.co intellitxt.com intercom.io invitemedia.com ipapi.co ironsrc.com is-best.net ixigua.com jivox.com joystickinteractive.com kameleoon.com kameleoon.eu keywordblocks.com kissmetrics.com klaviyo.com kochava.com krxd.net kylelierman.com leanplum.com lgsmartad.com lijit.com list-manage.com list.ru liveadvert.com liveramp.com llnwd.net log.pinterest.com loggly.com logs.roku.com lotame.com luckyorange.com mailchimp.com mailerlite.com mandrillapp.com mangoads.vn marketingautomation.services marketo.com matomo.cloud media.net meetrics.net metric.gstatic.com mgid.com micpn.com mixpanel.com mktoresp.com moatads.com mobileapptracking.com monetate.net mopub.com motigo.com mouseflow.com mpstat.us mscnet.com naturalbid.com netcabo.pt newrelic.com news-subscribe.com nielsen.com ninthdecimal.com nonstoppartner.net nr-data.net ojrq.net omniture.com omtrdc.net onclickalgo.com onclickgenius.com onclickperformance.com onesignal.com online-metrix.net ono.com openx.net optimizely.com ourtoolbar.com outbrain.com pacbell.net page.link pardot.com parsely.com permutive.com pingdom.com pixel.facebook.com pixel.wp.com placelocal.com plausible.io playziz.com plista.com popads.net privacy-center.org propellerads.com pstatp.com pubmatic.com pubnub.com px-cloud.net qq.com qualtrics.com quantcast.com quantcount.com quantserve.com regularimptracker.xyz res.rr.com revcontent.com rfihub.com rfksrv.com rlcdn.com rockyou.com rubiconproject.com s.youtube.com sailthru.com samsungacr.com samsungads.com sbcglobal.net sc-static.net scarabresearch.com scorecardresearch.com seaboblit.com segment.com segment.io sendgrid.net sendinblue.com sentry.io serving-sys.com sharethis.com sharethrough.com sig-eb.me silveregg.net singular.net sizmek.com skimlinks.com smartadserver.com smartclip.net smartology.net snssdk.com socialannex.com sovrn.com startappservice.com statcounter.com stats.wp.com stofanet.dk supersonicads.com swbell.net swrve.com taboola.com tagcommander.com tapad.com tapfiliate.com tapjoy.com targetnet.com teads.tv tealiumiq.com techtarget.com telemetry.microsoft.com themoneytizer.com tiqcdn.com top.mail.ru tpnet.pl tr.snapchat.com tremorhub.com triplelift.com trk.pinterest.com truoptik.com uanalysys.cn unityads.unity3d.com unpkg.com urbanairship.com veinteractive.com vungle.com weather.com web3000.com weborama.fr webtrends.com wikimedia.org wns.windows.com xg4ken.com xiti.com xsph.ru yahoo.com yandex.ru ydigitalmedia.com yieldmo.com younetmedia.com zemanta.com`.split(" ");
const PROTEGES = `airbnb.fr airfrance.fr amazon.com amazon.fr ameli.fr anthropic.com ants.gouv.fr app.franceconnect.gouv.fr apple.com assure.ameli.fr banquepopulaire.fr bfmtv.com bit.ly blablacar.fr booking.com boursobank.com boursorama.com bouyguestelecom.fr caf.fr caisse-epargne.fr canalplus.com carrefour.fr cdiscount.com cdninstagram.com cfspart.impots.gouv.fr chatgpt.com cic.fr claude.ai clients.boursobank.com clients.boursorama.com cloudflare.com connexion-mabanque.bnpparibas cosmics.fr credit-agricole.fr creditmutuel.fr darty.com decathlon.fr deepl.com deezer.com discord.com discordapp.com doctolib.fr dropbox.com edf.fr education.gouv.fr engie.fr facebook.be facebook.com facebook.fr facebook.net fbcdn.net fnac.com fortuneo.fr france.tv franceconnect.gouv.fr franceinfo.fr francetravail.fr free.fr github.com githubusercontent.com gitlab.com gmail.com google.com google.fr gstatic.com hellobank.fr i.pinimg.com icloud.com ikea.com iledefrance-mobilites.fr impots.gouv.fr info-retraite.fr instagram.com labanquepostale.fr laposte.fr laposte.net lassuranceretraite.fr lcl.fr leboncoin.fr leclerc.com lefigaro.fr legifrance.gouv.fr lemonde.fr leparisien.fr linkedin.com live.com live.fr m.youtube.com mabanque.bnpparibas mediapart.fr meteofrance.com meteofrance.fr microsoft.com monespacesante.fr n26.com netflix.com netlify.app notion.so office.com openai.com orange.fr ouest-france.fr outlook.com particuliers.sg.fr paypal.com pinimg.com pinterest.com pinterest.fr qonto.com radiofrance.fr ratp.fr reddit.com revolut.com s.pinimg.com service-public.fr service-public.gouv.fr sfr.fr sg.fr signal.org sncf-connect.com sncf.com societegenerale.fr spotify.com stackoverflow.com t.co t.me tailscale.com telegram.org tf1.fr thetrainline.com tiktok.com tinyurl.com trainline.com twimg.com twitch.tv twitter.com urssaf.fr vercel.app vinted.fr whatsapp.com whatsapp.net wikipedia.org wise.com wordpress.com wordpress.org wp.com www.google.com www.youtube.com x.com youtube.com zoom.us`.split(" ");
const PROTEGES_ET_SOUS_DOMAINES = `android-safebrowsing.google.com brsimg.com connectivitycheck.gstatic.com consent.youtube.com dns.google.com encrypted-tbn0.gstatic.com encrypted-tbn1.gstatic.com encrypted-tbn2.gstatic.com encrypted-tbn3.gstatic.com encrypted-vtbn0.gstatic.com encrypted-vtbn1.gstatic.com ggpht.com googlevideo.com img.youtube.com jnn-pa.googleapis.com maps.gstatic.com n2f.com safebrowsing.google.com safebrowsing.googleapis.com sb-ssl.google.com t0.gstatic.com t1.gstatic.com t2.gstatic.com t3.gstatic.com www.youtube-nocookie.com youtube.googleapis.com youtubei.googleapis.com ytimg.com`.split(" ");
const VERIFIES = `fonts.googleapis.com fonts.gstatic.com ajax.googleapis.com cdn.jsdelivr.net cdnjs.cloudflare.com i.ytimg.com fr.wikipedia.org en.wikipedia.org www.wikipedia.org duckduckgo.com www.qwant.com www.ecosia.org example.com example.org www.mozilla.org archive.org www.openstreetmap.org tile.openstreetmap.org jul1n.github.io cosmics.fr api.github.com raw.githubusercontent.com docs.github.com code.jquery.com www.insee.fr www.data.gouv.fr www.arte.tv www.liberation.fr www.lequipe.fr mail.google.com drive.google.com maps.google.com accounts.google.com calendar.google.com docs.google.com www.python.org www.npmjs.com pypi.org www.steampowered.com store.steampowered.com www.bbc.com www.theguardian.com pi-hole.net adguard.com ublockorigin.com`.split(" ");

// VERIFIES : noms contrôlés un par un, le 24 décembre 2026, contre la liste complète entière.

const enRegles = (noms) => new Set(noms);
export const focusExtrait = enRegles(REGLES_FOCUS);
const complete = enRegles(REGLES_COMPLETE);
const proteges = new Set([...PROTEGES, ...PROTEGES.map((d) => "www." + d), ...VERIFIES]);

// Le format des listes : une règle par ligne, « ||domaine^ ».
export const lireListe = (texte) =>
  new Set([...texte.matchAll(/^\|\|([a-z0-9._-]+)\^(?:\$important)?\s*$/gim)].map((m) => m[1].toLowerCase()));

// « ||domaine^ » arrête le domaine et tous ses sous-domaines : on essaie donc le nom, puis chacun de ses parents.
export function regleQuiArrete(nom, regles) {
  const parties = nom.split(".");
  for (let i = 0; i < parties.length - 1; i++) {
    const candidat = parties.slice(i).join(".");
    if (regles.has(candidat)) return candidat;
  }
  return null;
}

// { etat: "arretee" | "passe" | "inconnu", regle }
export function jugerFocus(nom, regles, entiere) {
  const regle = regleQuiArrete(nom, regles);
  return regle ? { etat: "arretee", regle } : { etat: entiere ? "passe" : "inconnu" };
}
export function jugerComplete(nom) {
  const regle = regleQuiArrete(nom, complete);
  if (regle) return { etat: "arretee", regle };
  const sur = proteges.has(nom) || PROTEGES_ET_SOUS_DOMAINES.some((d) => nom === d || nom.endsWith("." + d));
  return { etat: sur ? "passe" : "inconnu" };
}

// Accepte un nom, ou une adresse entière collée depuis la barre du navigateur.
export function lireNom(saisie) {
  try {
    const nom = new URL(/^[a-z]+:\/\//i.test(saisie.trim()) ? saisie.trim() : "http://" + saisie.trim()).hostname.replace(/\.$/, "");
    return /^(?=.{4,253}$)([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(nom) ? nom : null;
  } catch { return null; }
}

// Un échantillon de vrais noms, tels qu'une journée ordinaire peut en demander. Le choix est le nôtre, les verdicts sont ceux des listes.
export const REQUETES = [
  { nom: "fr.wikipedia.org", role: "Encyclopédie" },
  { nom: "securepubads.g.doubleclick.net", role: "Publicité, Google" },
  { nom: "www.google-analytics.com", role: "Mesure d’audience, Google" },
  { nom: "www.service-public.fr", role: "Site public" },
  { nom: "cdn.taboola.com", role: "Articles sponsorisés" },
  { nom: "static.hotjar.com", role: "Enregistrement des gestes" },
  { nom: "meteofrance.com", role: "Météo" },
  { nom: "aax.amazon-adsystem.com", role: "Publicité, Amazon" },
  { nom: "connect.facebook.net", role: "Module de Facebook" },
  { nom: "fonts.gstatic.com", role: "Polices de caractères" },
  { nom: "static.criteo.net", role: "Reciblage publicitaire" },
  { nom: "ib.adnxs.com", role: "Enchères publicitaires" },
  { nom: "i.ytimg.com", role: "Images de YouTube" },
  { nom: "xiti.com", role: "Mesure d’audience" },
  { nom: "www.radiofrance.fr", role: "Radio" },
  { nom: "sb.scorecardresearch.com", role: "Mesure d’audience" },
];
export const jugerRequete = (nom, listes) => {
  if (listes.focus) { const regle = regleQuiArrete(nom, focusExtrait); if (regle) return { etat: "arretee", regle, liste: "focus" }; }
  if (listes.complete) { const v = jugerComplete(nom); if (v.etat === "arretee") return { ...v, liste: "complete" }; }
  return { etat: "passe" };
};
