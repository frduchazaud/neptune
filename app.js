// Architecture en boucle : état -> vue(état) -> message -> maj(état, message) -> état.
// Les règles sont dans regles.js (pur). Ici : état, vues, hasard et stockage.
{
const R = Regles, G = Registre, P = Scores, CLE = "neptune-v2";
const PAIRES = MOTS.flatMap(([, ps]) => ps);
const DEBUTS = MOTS.reduce((acc, [t, ps]) => [...acc, { t, de: acc.length ? acc.at(-1).a : 0, a: (acc.length ? acc.at(-1).a : 0) + ps.length }], []);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pl = (n, s) => `${n} ${s}${n > 1 && !s.endsWith("s") ? "s" : ""}`;
const virgule = x => x.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signe = x => { const n = Math.round(x); return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`; };
const taux = (a, b) => `${Math.round(100 * a / b)} %`;
const graine = () => Math.floor(Math.random() * 65536);

const INIT = {
  v: 2, ecran: "accueil", joueurs: [1, 2, 3, 4, 5].map(id => G.neuf(id, `Joueur ${id}`)), absents: [], suiv: 6, journal: [], cle: null,
  u: 1, w: 1, surprise: false, protege: true, multi: false, sp: [], themes: MOTS.map(t => t[0]), perso: false,
  mots: [], vus: [], g: null, passe: [], noms: [], ids: [], carte: 0, ouverte: false, mode: null, invite: { code: "", cfg: null, num: null, noms: null }, embarque: 0, moi: null, suite: "accueil", partage: null, connue: null, joueeLe: 0, sansMoi: false, dlg: null, msg: ""
};

/* ---------- Dessins ---------- */
const PEAUX = ["#f6cfb2", "#fbdcc6", "#ffe3d0", "#f3c6a5", "#f9d3bd", "#f7d9bf"];
const HABITS = ["#1f4f8f", "#f2b632", "#d8442f", "#f4fbf9", "#17324d", "#2a9d8f", "#f07c3c"];
const CHAPEAUX = [
() => `<path d="M24 24q26-20 52 0l-5 12q-21-8-42 0z" fill="#17324d"/><path d="M29 33q21-8 42 0v6q-21-7-42 0z" fill="#f2b632"/><path d="M30 39q20-8 40 0-4 6-20 5-16 1-20-5z" fill="#062a3d"/><path d="M50 17v11M46 21h8M44 25q6 6 12 0" stroke="#f2b632" stroke-width="2.200" fill="none"/>`,
  c => `<path d="M27 42q0-26 23-26t23 26q-23-8-46 0z" fill="${c}"/><circle cx="50" cy="15" r="6" fill="#f4fbf9"/><path d="M26 36q24-8 48 0v8q-24-8-48 0z" fill="#f4fbf9"/>`,
  () => `<path d="M26 52q-4-34 24-34t24 34q-3-16-14-18-14 6-26 0-6 6-8 18z" fill="#062a3d"/>`,
  c => `<path d="M28 40q0-22 22-22t22 22z" fill="${c}"/><path d="M50 34h34q2 6-4 7H50z" fill="${c}"/><path d="M50 34h34l-2 3H50z" fill="#0003"/>`,
  () => `<path d="M24 74q-6-56 26-56t26 56q-8 2-9-8l-2-26q-15 2-24-6-6 8-7 32-1 10-10 8z" fill="#7a2f16"/>`,
  () => `<path d="M26 36q-2-16 24-16t24 16q-24-7-48 0z" fill="#f4fbf9"/><path d="M28 34q22-7 44 0v7q-22-7-44 0z" fill="#1f4f8f"/><circle cx="50" cy="19" r="5" fill="#d8442f"/>`
];
const visage = (k, role) => {
  if (role === "sirene") return `<g transform="translate(50 67) scale(1.12)">${sirene(-34)}</g>`; // ailes levées, pour tenir dans le cadre
  const p = PEAUX[k % 6], h = role === "naufrage" ? "#e9dcd6" : HABITS[k % 7], ch = CHAPEAUX[(k * 5 + (k / 6 | 0)) % 6];
  const yeux = !role && k % 4 === 3
    ? `<path d="M31 49h17l-2 9q-7 4-13 0zM52 49h17l-2 9q-7 4-13 0zM46 50h8v3h-8z" fill="#062a3d"/><path d="M35 51l5 0-4 5z" fill="#fff6"/>`
    : `<circle cx="41" cy="54" r="3" fill="#062a3d"/><circle cx="59" cy="54" r="3" fill="#062a3d"/>${k % 4 === 1 && !role ? `<g fill="none" stroke="#062a3d" stroke-width="2.5"><circle cx="41" cy="54" r="8"/><circle cx="59" cy="54" r="8"/><path d="M49 54h2"/></g>` : `<path d="M36 ${47 - k % 2}l9 -1M55 46l9 ${1 - k % 2}" stroke="#062a3d" stroke-width="2.5" stroke-linecap="round"/>`}`;
  const bouche = role === "naufrage" ? `<path d="M43 70h14" stroke="#062a3d" stroke-width="3" stroke-linecap="round"/>`
    : k % 5 === 2 && !role ? `<path d="M50 66q-8-5-15 3 8 4 15 0 7 4 15 0-7-8-15-3z" fill="#062a3d"/>` : `<path d="M42 69q8 ${k % 3 ? 7 : 2} 16 0" stroke="#062a3d" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return `<path d="M8 118q0-30 32-32h20q32 2 32 32z" fill="${h}"/><path d="M66 86.500q26 4 26 31.500H70z" fill="#0002"/><path d="M42 76h16v13q-8 8-16 0z" fill="${p}"/><path d="M42 80q8 6 16 0v4q-8 5-16 0z" fill="#0002"/>`
    + (!role && k % 2 === 0 ? `<path d="M15 98q35 8 70 0M10 108q40 9 80 0" stroke="${k % 7 === 3 ? "#1f4f8f" : "#f4fbf9"}" stroke-width="4" fill="none"/>` : !role ? `<path d="M38 86q12 12 24 0l3 5-11 7 4 11-8-7-8 7 4-11-11-7z" fill="${k % 7 === 2 ? "#f2b632" : "#d8442f"}"/>` : "")
    + `<rect x="28" y="26" width="44" height="54" rx="21" fill="${p}"/><path d="M60 28q12 6 12 20v11q0 18-14 21 6-20 2-52z" fill="#0001"/>`
    + (role === "naufrage" ? `<path d="M34 87l10 9 6-5 6 6 10-10 5 2-12 20-9-8-8 9-14-21z" fill="#c9b8a4"/>` : "")
    + (role === "naufrage" ? `<path d="M29 58q0 30 21 32 21-2 21-32-6 9-11 7-10-4-20 0-5 2-11-7z" fill="#8a5a33"/><path d="M29 62q-1 30 21 28 21 2 21-28" fill="none"/><g transform="translate(0 -5)"><path d="M29 47q-1-21 21-23 22 2 21 23-21 6-42 0z" fill="#6f4627"/><path fill-rule="evenodd" d="M50 5q3 0 6 4l37 31-7 1 3 3-9-1-2 4-6-2q-22 5-44 0l-5 3-3-4-9 1 2-4-7-1L44 9q3-4 6-4zM57 17l7 4-2 6-6-1zM29 32l8-4 4 6-6 6-7-2zM66 36l7-3 5 6-9 2z" fill="#e8c46a"/><path d="M50 7l6 4 37 29-7 1 3 3-9-1-2 4-6-2-6 1z" fill="#0001"/><path d="M47 11L36 25M50 9l-4 35M69 24l6 6M40 36q10 2.500 21 .500M33 24q10 3 21 2M17 37l5-4" stroke="#b98d35" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M57 19l3 3M37 31l-4 1M28 37l3-2M74 34l-2 3" stroke="#e8c46a" stroke-width="1.600" stroke-linecap="round"/></g>` : ch(HABITS[(k + 3) % 7]))
    + yeux + bouche;
};
// Marin en bachi à pompon rouge, salut de la main droite.
// Pavillon français, bandes de 30, 33 et 37 % comme en mer, sur une hampe inclinée vers la gauche.
// Il est fait de fines lamelles : décalées dans le temps, elles le font flotter (« --i » = rang depuis la hampe).
const PAVILLON = (() => {
  const N = 25, L = 37, H = 28, pente = .2, haut = u => 8 + 2.2 * Math.sin(u * 5.2) * Math.min(1, u * 3), pt = (u, b) => `${(38 - u * L + b * H * pente).toFixed(2)} ${(haut(u) + b * H).toFixed(2)}`;
  const lamelle = i => { const a = i / N, z = Math.min(1, (i + 1.25) / N), m = (i + .5) / N; return `<path class="lame" style="--i:${i}" d="M${pt(a, 0)}L${pt(z, 0)}L${pt(z, 1)}L${pt(a, 1)}z" fill="${m < .3 ? "#2b50b0" : m < .63 ? "#fff" : "#e1303a"}"/>`; };
  return `<svg class="pavillon" width="58" height="104" viewBox="0 0 58 104" aria-hidden="true"><path d="M56 102L37 4" stroke="#c98a4a" stroke-width="3.500" stroke-linecap="round"/>${Array.from({ length: N }, (_, i) => lamelle(i)).join("")}<circle cx="37" cy="4" r="3.500" fill="#f2b632"/></svg>`;
})();
const MATELOT = `<svg class="matelot" width="106" height="117" viewBox="0 0 112 124" aria-hidden="true">
<circle cx="60" cy="66" r="52" fill="#ff9d72"/><path d="M24 124q-1-33 28-35h22q30 2 29 35z" fill="#f4fbf9"/><path d="M27 106q36 9 74 0M25 116q38 9 78 0" stroke="#1f4f8f" stroke-width="4" fill="none"/>
<path d="M56 78h14v14q-7 7-14 0z" fill="#f3c6a5"/><path d="M45 88l18 21 18-21-9-3q-9 10-18 0z" fill="#1f4f8f"/><path d="M58 103h10l-2 9h-6z" fill="#d8442f"/>
<rect x="42" y="33" width="42" height="53" rx="20" fill="#fbdcc6"/><path d="M72 35q12 6 12 20v11q0 17-13 20 6-20 1-51z" fill="#0001"/>
<circle cx="55" cy="58" r="3" fill="#062a3d"/><circle cx="72" cy="58" r="3" fill="#062a3d"/><path d="M68 49l9 1" stroke="#062a3d" stroke-width="2.500" stroke-linecap="round"/><path d="M55 71q8 8 17 0" stroke="#062a3d" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M35 29q-3-17 28-17t28 17q-1 6-7 7H42q-6-1-7-7z" fill="#f4fbf9"/><path d="M41 33h44v10q-22-6-44 0z" fill="#17324d"/><path d="M52 36.500h22" stroke="#f2b632" stroke-width="2.500" stroke-linecap="round"/><circle cx="63" cy="11" r="8" fill="#d8442f"/><path d="M58 8q4-4 8-2" stroke="#ff8b6a" stroke-width="2.500" fill="none" stroke-linecap="round"/>
<g class="bras"><path d="M36 98L10 94" stroke="#f4fbf9" stroke-width="15" stroke-linecap="round"/><path d="M27 89l-2 15" stroke="#1f4f8f" stroke-width="4"/>
<g class="avantbras"><path d="M10 94L25 75.500" stroke="#f4fbf9" stroke-width="15" stroke-linecap="round"/><path d="M8.500 83.500l12 9.500M15.500 74.500l12 9.500" stroke="#1f4f8f" stroke-width="4"/>
<g transform="translate(27.500 72.500) rotate(39)" stroke="#dba385" stroke-width="1.200" stroke-linejoin="round" stroke-linecap="round"><path d="M-6 3v-13q-1-3-.5-8.500 0-2.500 1.900-2.500 1.700 0 1.800 2v-4.500q0-2.300 1.900-2.300t1.900 2.300v-.7q0-2.300 1.900-2.300t1.900 2.300v3.200q.2-1.800 1.800-1.800 1.700 0 1.700 2.200V-12q2.700-3.500 4.200-2.300 1.300 1.100-.2 3.800L8.500-2q-1.500 3-2.500 5z" fill="#fbdcc6"/><path d="M-2.800-18.500v6M1-20v7.500M4.800-19v6.500M-4-7q5-2.500 9 1M7.500-11q-4 3-3.500 8" fill="none"/></g></g></g></svg>`;
const tailleNom = nom => nom.length <= 7 ? "" : nom.length <= 11 ? "moyen" : "long";
const portrait = (k, role) => `<svg viewBox="0 0 100 118" aria-hidden="true">${visage(k, role)}</svg>`;
const place = (k, role, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${visage(k, role)}</g>`;
const vague = (y, c, d) => `<path d="M${-d - 240} ${y}${"q20-13 40 0t40 0".repeat(9)}V260H${-d - 240}z" fill="${c}"/>`;
// Sirène de l'Odyssée : femme-oiseau, dessinée autour de (0, 0). Neptune occupe le même cadre de 100 x 118 que les visages.
const aile = `<path d="M9 1C22-26 44-40 66-32 62-26 65-20 58-17 61-10 54-5 47-6 47 1 39 5 32 3 28 11 17 11 9 9z" fill="#5a3a63"/><path d="M11 1C24-17 42-27 58-27 50-22 50-17 44-15 45-9 39-5 34-6 32 1 22 4 11 5z" fill="#855a86"/><path d="M20-3q10-12 24-17M22 2q8-7 16-10" stroke="#b98ab0" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const sirene = (angle = 0) => `${["scale(-1 1) ", ""].map(m => `<g transform="${m}rotate(${angle} 9 4)"><g class="aile">${aile}</g></g>`).join("")}
<path d="M-7 24l-8 21 8-4 3 9 4-7 4 7 3-9 8 4-8-21z" fill="#5a3a63"/><path d="M-6 27v11m-5 4l5-5 5 5m-5-5v6M6 27v11m-5 4l5-5 5 5m-5-5v6" stroke="#f2b632" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-11-3Q-17 20 0 31 17 20 11-3 0-9-11-3z" fill="#855a86"/><path d="M-8 6q4 5 8 0 4 5 8 0M-9 14q4.500 5 9 0 4.500 5 9 0M-5 22q2.500 4 5 0 2.500 4 5 0" stroke="#b98ab0" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M-15-4q-9 4-13 0 7-2 7-9-7 3-10-1 9-4 10-15 3-16 21-16t21 16q1 11 10 15-3 4-10 1 0 7 7 9-4 4-13 0z" fill="#1c1836"/><path d="M-5-10H5v9q-5 5-10 0z" fill="#efc9b4"/>
<rect x="-13" y="-37" width="26" height="31" rx="12.500" fill="#fbdcc6"/><path d="M-14-24q-1-17 14-17t14 17q-5-3-7-9-4 5-9 5-7 0-12 4z" fill="#1c1836"/>
<path d="M-10-24.500l8 4M10-24.500l-8 4" stroke="#1c1836" stroke-width="2.800" stroke-linecap="round"/><path d="M-9.500-20.500l7 3.200q-3.500 3-7-3.200zM9.500-20.500l-7 3.200q3.500 3 7-3.200z" fill="#d8442f"/>
<path d="M-7-12q7-4 14 0-2 5-7 5t-7-5z" fill="#6b1f2a"/><path d="M-5-12.800l1.500 3.500 1.700-4zM5-12.800l-1.500 3.500-1.700-4z" fill="#fff"/>`;
const neptune = `<path d="M9 118V-14M-5-14v13q0 9 14 9t14-9v-13" stroke="#c98a12" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M9-30l7 16H2zM-5-25l5.500 13h-11zM23-25l5.500 13h-11z" fill="#c98a12"/>
<path d="M8 118q0-30 32-32h20q32 2 32 32z" fill="#0f8f86"/><path d="M66 86.500q26 4 26 31.500H70z" fill="#0002"/><path d="M20 118q2-24 26-32h14q-26 10-28 32z" fill="#f2b632"/>
<path d="M27 34Q14 52 20 80q4 14 14 12h32q10 2 14-12 6-28-7-46z" fill="#dfeef0"/><rect x="28" y="26" width="44" height="54" rx="21" fill="#fbdcc6"/><path d="M60 28q12 6 12 20v11q0 18-14 21 6-20 2-52z" fill="#0001"/>
<path d="M27 56q-3 26 5 36 3 9 9 8 3 9 9 9t9-9q6 1 9-8 8-10 5-36-5 9-12 7-11-5-22 0-7 2-12-7z" fill="#f4fbf9"/><path d="M36 78q1 10 6 15M50 80v20M64 78q-1 10-6 15" stroke="#c4dcdf" stroke-width="2.500" fill="none" stroke-linecap="round"/>
<path d="M50 65q-8-5-16 4 9 3 16 0 7 3 16 0-8-9-16-4z" fill="#dfeef0"/><path d="M45 72q5 3 10 0" stroke="#062a3d" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="41" cy="54" r="3" fill="#062a3d"/><circle cx="59" cy="54" r="3" fill="#062a3d"/><path d="M34 46l12 2M66 46l-12 2" stroke="#f4fbf9" stroke-width="4.500" stroke-linecap="round"/>
<path d="M27 38l-4-24 13 10L50 6l14 18 13-10-4 24q-23-7-46 0z" fill="#f2b632"/><path d="M27 38l-1-6q24-8 48 0l-1 6q-23-7-46 0z" fill="#c98a12"/><circle cx="50" cy="22" r="3.500" fill="#d8442f"/>
<path d="M12 108l16-10" stroke="#fbdcc6" stroke-width="13" stroke-linecap="round"/><rect x="0" y="86" width="18" height="17" rx="7" fill="#fbdcc6"/><path d="M2 92h13M2 97h13" stroke="#e0a988" stroke-width="1.500" stroke-linecap="round"/>`;
// Bras gauche du naufragé, passé par-dessus son débris de bois ; le droit est son reflet.
const bras = `<path d="M21 197Q5 200 7 208t15 1" stroke="#dccbc3" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 203l3 3-2 2 3 3-3 3" stroke="#c9b8a4" stroke-width="1.500" fill="none"/><path d="M22 204h9q6 0 6 5v6q0 2-2 2t-2-2q0 2.500-2.200 2.500T28.600 215q0 2.500-2.200 2.500T24.200 215q0 2-2 1.500t-1.700-3z" fill="${PEAUX[3]}" stroke="#c98f70" stroke-width="1"/><path d="M33 215v-4M28.600 215v-4M24.200 215v-3.500" stroke="#c98f70" stroke-width="1" stroke-linecap="round"/>`;
document.head.insertAdjacentHTML("beforeend", `<style>${Aube.styles()}</style>`); // lever du jour : voir aube.js
const etoile = ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const astres = `<g class="astres"><g class="lune"><circle cx="169" cy="35" r="44" fill="url(#clair)"/><path d="M168 18a17 17 0 1 0 13 27 14 14 0 0 1-13-27z" fill="#fdf6d8"/></g><g fill="#fff">${[[12, 12, 1.2], [38, 20, .8], [66, 10, 1.4], [92, 26, .9], [118, 12, 1], [128, 44, 1.3], [134, 74, .8], [28, 66, 1.1], [62, 78, .9], [10, 96, .9], [76, 104, 1], [200, 14, 1.3], [214, 52, .9], [196, 62, 1.1], [238, 20, 1], [256, 72, 1.2], [284, 14, 1.4], [300, 48, .9], [322, 18, 1], [330, 62, 1.3], [352, 10, .9], [384, 14, 1.3], [366, 58, 1], [390, 74, .9], [346, 92, 1.1], [286, 92, .8]].map(etoile).join("")}</g></g>`;
const scene = `<svg class="scene" viewBox="0 0 400 240" role="img" aria-label="Une sirène ailée à l'air méchant vole au-dessus d'un équipage dans sa barque ; un naufragé et Neptune, trident en main, sont dans l'eau">
<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop class="c-haut"/><stop class="c-horizon" offset="1"/></linearGradient>
<radialGradient id="halo"><stop class="c-disque" offset=".3" stop-opacity=".75"/><stop class="c-disque" offset=".6" stop-opacity=".22"/><stop class="c-disque" offset="1" stop-opacity="0"/></radialGradient><radialGradient id="clair"><stop offset=".3" stop-color="#cfdcff" stop-opacity=".35"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></radialGradient>${Aube.filtre}</defs>
<path d="M0 0h400v240H0z" fill="url(#ciel)"/>${astres}
<g class="soleil"><circle class="halo" cx="${Aube.SOLEIL.x}" cy="${Aube.SOLEIL.y}" r="125" fill="url(#halo)"/><circle cx="${Aube.SOLEIL.x}" cy="${Aube.SOLEIL.y}" r="${Aube.SOLEIL.r}" class="c-disque"/></g>
${Aube.eclaire(`<path class="nuage" d="M20 44q4-14 20-12 8-14 24-6 18-4 20 12 14 0 14 6z" fill="#fff6e6"/><path class="nuage" d="M334 34q4-10 16-9 8-10 20-3 14-2 15 9 9 0 9 3z" fill="#fff6e6"/>
<g transform="translate(51 0)"><path d="M36 132l5-62h16l5 62z" fill="#f4fbf9"/><path d="M39.500 92h19l1.500 16H38zM37 122h24l1 10H36z" fill="#d8442f"/><path d="M40 58h18v12H40z" fill="#ffe08a"/><path d="M37 58l12-11 12 11zM37 70h24v3H37z" fill="#17324d"/><path d="M52 70h5l5 62h-7z" fill="#0002"/><path d="M4 142q20-22 46-18 34-2 44 18z" fill="#4c7f86"/></g>
<g class="flot0">${vague(134, "#3aa3ad", 10)}</g>`)}${Aube.reflets("du-soleil", [[312, 146, 26], [330, 151, 20], [308, 156, 17], [322, 161, 22], [312, 167, 13], [326, 173, 16], [312, 180, 11]])}${Aube.eclaire(`
<g class="kraken"><path d="M352 190q-6-44 16-66 14-14 24-2 7 11-4 16-6 1-6-5-12 12-6 57z" fill="#c2506b"/><path d="M364 180q-5-30 8-46" stroke="#f0a3a8" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round" fill="none"/></g>
<g class="barque">${place(1, "", 108, 86, .72)}${place(4, "", 226, 86, .72)}${place(5, "", 194, 76, .76)}${place(12, "", 146, 70, .8)}
<path d="M92 146q104 20 208-2-10 62-44 72H138q-36-12-46-70z" fill="#9a5630"/><path d="M92 146q104 20 208-2l-3 13q-102 20-202 2z" fill="#f4fbf9"/><path d="M104 180q92 16 184-2M118 199q80 11 154-2" stroke="#7a3f20" stroke-width="3" fill="none"/><path d="M262 153q22-3 38-9-10 62-44 72h-14q20-20 20-63z" fill="#0002"/></g>
<g class="flot1">${vague(196, "#1d86a0", 30)}</g>`)}${Aube.reflets("du-soleil", [[306, 206, 17], [324, 211, 21], [300, 216, 12]])}${Aube.reflets("de-lune", [[168, 206, 13], [180, 211, 9], [160, 215, 11]])}${Aube.eclaire(`
<g class="neptune"><g transform="translate(302 126) scale(.9)">${neptune}</g></g><g class="epave">${place(3, "naufrage", 2, 114, .86)}
<path d="M-6 204l9 3 5-4 74 1 5-3 1 5 8 1-5 4 6 5-9 1-3 3-83-1-5-2-7 1z" fill="#b9783f"/><path d="M8 208.500l33 .500M52 213l32-1M14 214.500l22 .500M58 207.500l18 .500" stroke="#7a4a22" stroke-width="1.800" stroke-linecap="round"/>${bras}<g transform="translate(90 0) scale(-1 1)">${bras}</g></g>
<g class="flot2">${vague(222, "#0f7a96", 5)}</g>`)}${Aube.reflets("du-soleil", [[314, 232, 24], [296, 236, 13], [330, 237.5, 17]])}${Aube.reflets("de-lune", [[164, 231, 14], [182, 234.5, 11], [156, 237.5, 9]])}
${Aube.eclaire(`<g class="vol"><g transform="translate(266 47) scale(.92)">${sirene()}</g></g>`)}</svg>`;

/* ---------- Lecture de l'état ---------- */
// Partie rejointe dont on attend le score : proposée à l'accueil pendant un jour, ou jusqu'à ce qu'on crée soi-même une partie.
const aDebarquer = s => !!s.invite.cfg && s.invite.num !== null && s.invite.depuis > Math.max(s.joueeLe ?? 0, maintenant() - 86400);
// Embarqué : on a présenté son QR code au commandant (heure en secondes) et on attend son mot. Même durée de validité.
const embarque = s => s.embarque > Math.max(s.joueeLe ?? 0, maintenant() - 86400);
const reglage = s => R.ajuste(s.joueurs.length, s);
const nomDe = (s, i) => esc(s.noms[i] ?? `Joueur ${i + 1}`);
const reserve = s => [
  ...DEBUTS.filter(d => s.themes.includes(d.t)).flatMap(d => Array.from({ length: d.a - d.de }, (_, k) => d.de + k)),
  ...(s.perso && !s.multi ? s.mots.map(m => m.join("/")) : [])
];
const inedites = s => reserve(s).filter(x => !s.vus.includes(x));
const LIB = { marin: "Marin", sirene: "Sirène", naufrage: "Naufragé" };

/* ---------- Transitions ---------- */
const maintenant = () => Math.floor(Date.now() / 1000);
// connue = dernière partie à laquelle on a participé sans la créer : { date, noms, num } si on l'a rejointe (noms = null par code tapé), { date, ids } si on en a reçu le score.
// « Nouvelle partie » la reprend une fois, puis la table redevient modifiable librement.
const preremplit = s => {
  if (!s.connue) return s;
  const { noms, num } = s.connue, libre = { ...s, connue: null };
  // Partie rejointe sans connaître les noms : table neuve de « Joueur n ».
  if (!noms && !s.connue.ids) return roles(G.taille(G.attable(libre, []), R.MIN));
  const [t, ids] = s.connue.ids ? [libre, s.connue.ids] : noms.reduce(([r, ids], nom, i) => { const x = G.reconnait(r, i === num ? s.moi : { nom }, ids); return [x.s, [...ids, x.id]]; }, [libre, []]);
  const u = G.attable(t, ids);
  return u.joueurs.length < R.MIN ? libre : u.joueurs.length === s.joueurs.length ? u : roles(u);
};
const lance = (s0, sansMoi) => {
  const v = G.valideTous(s0), s = v.s, double = G.doublon(s);
  if (v.conflit) return demandeNom(s, v.conflit);
  if (double) return { ...s, ecran: "reglages", msg: `Deux joueurs s'appellent ${double} : change l'un des deux noms.` };
  // Lancer sans soi se confirme sur « Nouvelle partie » ; rejouer avec la même table ne le redemande pas.
  const absent = s.moi && !G.soi(s.joueurs, s.moi);
  if (absent && sansMoi !== true && !(s.sansMoi && s0.ecran !== "reglages")) return { ...s0, dlg: {
    titre: "Appareiller sans toi ?", texte: `${s.moi.nom} n'est pas dans la liste des joueurs.`, a: "lanceSans", ok: "Appareiller quand même",
    ...(s.joueurs.length < R.MAX || s.joueurs.some(G.anonyme) ? { autre: { a: "monteABord", ok: "M'ajouter à la liste" } } : {})
  } };
  const res = reserve(s), neuf = inedites(s), dispo = neuf.length ? neuf : res;
  if (!dispo.length) return { ...s, msg: "Choisis au moins un thème de mots." };
  const x = dispo[Math.floor(Math.random() * dispo.length)], n = s.joueurs.length;
  const { u, w } = s.surprise ? R.surprise(n, Math.random) : reglage(s);
  const cfg = { idx: typeof x === "number" ? x : null, paire: typeof x === "number" ? PAIRES[x] : x.split("/"), graine: graine(), n, u, w, sp: R.actifs(n, s.sp) };
  return {
    ...s, connue: null, joueeLe: maintenant(), sansMoi: !!absent, ecran: "donne", g: R.partie(cfg), passe: [], noms: s.joueurs.map(j => j.nom.trim()), ids: s.joueurs.map(j => j.id), cache: s.surprise, protegeG: s.protege, multiG: s.multi,
    carte: 0, ouverte: false, choix: null, mode: null, msg: "", vus: [...(neuf.length ? s.vus : s.vus.filter(v => !res.includes(v))), x]
  };
};
const TRI = { par: "points", sens: -1 };
const joue = (s, g) => {
  if (g === s.g) return s;
  const t = { ...s, passe: [...s.passe, s.g], g, mode: null, msg: "", ecran: g.renvoi !== null ? "vote" : "bilan" };
  if (!g.fin) return t;
  const pts = R.points(g), cle = `${Date.now()}-${g.cfg.graine}`;
  return { ...G.compte(t, s.ids, pts, g.fin.gagnants, 1), ecran: "fin", tri: TRI, cle, journal: [...s.journal, { cle, ids: s.ids, roles: g.d.roles, gagnants: g.fin.gagnants, pts }] };
};
// Identifiant personnel : 72 bits au hasard, 12 caractères.
const uid = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(9)))).replace(/\+/g, "-").replace(/\//g, "_");
const roles = s => ({ ...s, ...R.suggestion(s.joueurs.length) });
const demandeNom = (s, id) => {
  const j = s.joueurs.find(x => x.id === id);
  return { ...s, dlg: {
    titre: `${j.nom.trim()} remplace ${j.ref} ?`, texte: `${j.ref} a déjà ${pl(j.pts, "point")} au rôle d'équipage.`,
    a: "remplace", x: id, ok: `${j.nom.trim()} est un autre joueur`, autre: { a: "renomme", x: id, ok: `Renommer ${j.ref} et garder ses résultats` }, non: { a: "restaure", x: id }
  } };
};
// Met un joueur à la table d'après son QR code ; la répartition des rôles suit l'effectif.
const assied = (s, badge) => { const r = G.flashe(s, badge, R.MAX); return { ...r, s: r.s.joueurs.length === s.joueurs.length ? r.s : roles(r.s) }; };
// Un joueur flashé a son téléphone : la partie passe en « Chacun sur son téléphone », pour que son mot l'attende en QR code.
const assiedFlashe = (s, badge) => { const r = assied(s, badge); return r.statut === "plein" ? r : { ...r, s: { ...r.s, multi: true } }; };
const bascule = (xs, x) => xs.includes(x) ? xs.filter(y => y !== x) : [...xs, x];
const ouvreCode = (s, texte) => {
  const p = R.decodePartage(texte, PAIRES), cfg = p?.cfg ?? null, code = p?.code ?? texte;
  const t = { ...s, ecran: "invite", ouverte: false, msg: cfg ? "" : code ? "Ce code n'est pas valide. Vérifie les 12 caractères." : "" };
  // Mot reçu : l'attente est finie. Code refusé pendant l'attente : la carte d'une partie précédente reste disponible.
  return !cfg && embarque(s) ? { ...t, invite: { ...s.invite, code } } : { ...t, embarque: 0, invite: { code, cfg, num: null, noms: p?.noms ?? null, ids: p?.ids ?? null } };
};
// Le propriétaire du téléphone reçoit directement sa carte, encore cachée ; s'il n'est pas reconnu avec certitude, il choisit dans la liste.
const attribue = s => {
  const { cfg, num, noms, ids } = s.invite, i = s.ecran === "invite" && cfg && num === null ? G.place(s.moi, noms, ids) : -1;
  return i < 0 ? s : MAJ.numero(s, i);
};

const MAJ = {
  va: (s, x) => ({ ...(x === "reglages" ? preremplit(s) : s), ecran: x, msg: "", ouverte: false, choix: null, mode: null }),
  taille: (s, x) => roles(G.taille(s, Math.min(R.MAX, Math.max(R.MIN, s.joueurs.length + +x)))),
  retire: (s, x) => s.joueurs.length <= R.MIN ? s : roles(G.retire(s, +x)),
  deplace: (s, x) => { const [de, vers] = x.split(":").map(Number); return { ...s, joueurs: R.deplace(s.joueurs, de, vers) }; },
  melange: s => ({ ...s, joueurs: R.melange(Math.random, s.joueurs) }),
  role: (s, x) => { const c = reglage(s), [k, d] = x.split(":"), n = { ...c, [k]: c[k] + +d }; return n.u < 0 || n.w < 0 || n.u + n.w < 1 || n.u + n.w > R.maxIntrus(s.joueurs.length) ? s : { ...s, ...n }; },
  option: (s, x) => ({ ...s, [x]: !s[x] }),
  special: (s, x) => ({ ...s, sp: bascule(s.sp, x) }),
  theme: (s, x) => ({ ...s, themes: bascule(s.themes, x), msg: "" }),
  tous: s => ({ ...s, themes: s.themes.length === MOTS.length ? [] : MOTS.map(t => t[0]), msg: "" }),
  lance: s => lance(s),
  lanceSans: s => lance(s, true),
  monteABord: s => ({ ...assied(s, s.moi).s, ecran: "reglages" }),
  // Toucher le critère déjà choisi inverse le tri ; un nouveau critère commence par le plus grand.
  trie: (s, x) => { const t = s.tri ?? TRI; return { ...s, tri: { par: x, sens: t.par === x ? -t.sens : -1 } }; },
  voir: s => ({ ...s, ouverte: true }),
  suivante: s => s.carte + 1 >= s.g.cfg.n ? { ...s, ouverte: false, ecran: "tour" } : { ...s, ouverte: false, carte: s.carte + 1 },
  regarde: (s, x) => ({ ...s, choix: +x, ouverte: false }),
  referme: s => ({ ...s, choix: null, ouverte: false }),
  designe: (s, x) => ({ ...s, dlg: { a: s.g.attente[0]?.t === "kraken" ? "kraken" : "vote", x: +x, titre: `Éliminer ${s.noms[+x]} ?`, ok: "Éliminer" } }),
  vote: (s, x) => joue(s, R.vote(s.g, +x)),
  kraken: (s, x) => joue(s, R.kraken(s.g, +x)),
  egalite: s => ({ ...s, mode: "egalite" }),
  departage: s => ({ ...s, mode: null, ecran: "tour", g: R.tourSuivant(s.g) }),
  devine: s => {
    const essai = document.getElementById("essai").value;
    if (!essai.trim()) return { ...s, msg: "Écris une proposition." };
    const t = joue(s, R.devine(s.g, essai));
    return { ...t, msg: t.g.fin?.camp === "naufrage" ? "" : `« ${essai.trim()} » n'est pas le mot des Marins.` };
  },
  continue: s => ({ ...s, msg: "", mode: null, ecran: "tour", g: s.g.attente.length ? s.g : R.tourSuivant(s.g) }),
  annule: s => {
    const g = s.passe.at(-1); if (!g) return s;
    const t = s.g.fin ? G.compte(s, s.ids, R.points(s.g), s.g.fin.gagnants, -1) : s;
    return { ...t, cle: null, journal: s.g.fin ? s.journal.filter(p => p.cle !== s.cle) : s.journal, g, passe: s.passe.slice(0, -1), ecran: g.attente.length ? "bilan" : "vote", msg: "", mode: null };
  },
  demande: (s, x) => {
    if (x === "donne") return { ...s, dlg: { a: "lance", titre: "Distribuer de nouveaux mots ? La partie en cours sera abandonnée.", ok: "Nouvelle donne" } };
    if (x === "abandon") return { ...s, dlg: { a: "abandonne", titre: "Abandonner le navire ?", texte: "La partie en cours sera effacée. Elle ne comptera ni dans les points ni dans l'ELO.", ok: "Abandonner le navire" } };
    if (x === "quitte") return { ...s, dlg: { a: "quitte", titre: "Quitter la partie ?", texte: "Ta carte sera effacée de ce téléphone. Si tu n'as pas récupéré le score, cette partie ne comptera pas ici.", ok: "Quitter la partie" } };
    if (x === "zero") return { ...s, dlg: { a: "zero", titre: "Remettre le rôle d'équipage à zéro ?", texte: "L'ELO, les points et les statistiques de tous les joueurs seront effacés. Leurs noms restent en mémoire.", ok: "Remettre à zéro" } };
    if (x === "tout") return { ...s, dlg: { a: "effaceTout", titre: "Supprimer les données du jeu ?", texte: "Tout sera effacé de ce navigateur, sans retour possible, et Neptune s'ouvrira comme la première fois. Pour garder les scores, partage-les d'abord depuis le rôle d'équipage.", ok: "Tout supprimer" } };
    const j = G.tous(s).find(k => k.id === +x);
    return !j ? s : s.joueurs.includes(j) && s.joueurs.length <= R.MIN ? { ...s, msg: `Il faut au moins ${R.MIN} joueurs à la table : remplace d'abord ${j.ref}.` }
      : { ...s, dlg: { a: "efface", x: j.id, titre: `Supprimer ${j.ref} ?`, texte: "Son nom et ses statistiques seront effacés de ce téléphone. L'ELO des autres ne change pas.", ok: "Supprimer" } };
  },
  // Page cachée, ouverte en touchant la version ; son lien « Retour » ramène à l'écran quitté.
  parametres: s => s.ecran === "parametres" ? s : { ...s, avant: s.ecran, ecran: "parametres", ouverte: false, msg: "" },
  // L'ancienne sauvegarde part aussi, sinon elle serait reprise. Les clés d'autres sites, qui partagent l'adresse, restent.
  effaceTout: () => { try { [CLE, ...Reprise.cles(localStorage)].forEach(k => localStorage.removeItem(k)); } catch { /* stockage indisponible */ } return accueille(INIT); },
  // Les points ne sont comptés qu'à la fin d'une partie : il n'y a rien à retirer.
  abandonne: s => ({ ...s, ecran: "accueil", g: null, passe: [], noms: [], ids: [], cle: null, reprise: null, mode: null, choix: null, ouverte: false, msg: "" }),
  efface: (s, x) => { const t = G.oublie(s, +x); return t.joueurs.length === s.joueurs.length ? t : roles(t); },
  zero: s => ({ ...G.zero(s), journal: [], passe: [], msg: "" }),
  valide: (s, x) => { const r = G.valide(s, +x); return r.conflit ? demandeNom(r.s, r.conflit) : r.s; },
  renomme: (s, x) => G.renomme(s, +x),
  restaure: (s, x) => G.restaure(s, +x),
  remplace: (s, x) => G.remplace(s, +x),
  rappelle: (s, x) => { const t = G.rappelle(s, +x); return t.joueurs.length === s.joueurs.length ? t : roles(t); },
  ferme: s => s,
  ajoute: s => {
    const ls = document.getElementById("lot").value.split("\n").map(l => l.trim()).filter(Boolean);
    const ps = ls.map(l => l.split(/\s*[\/;,]\s*/)).map(p => p.map(m => m.trim()));
    const bons = ps.filter(p => p.length === 2 && p[0] && p[1] && p[0].toLowerCase() !== p[1].toLowerCase()).map(p => p.map(m => m.slice(0, 60)));
    const deja = new Set(s.mots.map(m => m.join("/"))), neufs = bons.filter(p => !deja.has(p.join("/")) && deja.add(p.join("/")));
    document.getElementById("lot").value = "";
    return { ...s, mots: [...s.mots, ...neufs], perso: s.perso || !!neufs.length, msg: `${pl(neufs.length, "paire")} ajoutée${neufs.length > 1 ? "s" : ""}${ls.length > neufs.length ? `, ${ls.length - neufs.length} ignorée(s) : doublon ou format différent de « mot / mot »` : ""}.` };
  },
  oublie: (s, x) => ({ ...s, mots: s.mots.filter((_, i) => i !== +x), msg: "" }),
  rejoint: s => attribue(ouvreCode(s, document.getElementById("code").value)),
  numero: (s, x) => ({ ...s, ouverte: false, invite: { ...s.invite, num: +x, depuis: s.invite.depuis ?? maintenant() }, connue: { date: maintenant(), noms: s.invite.noms ?? null, num: +x } }),
  autreNum: s => ({ ...s, ouverte: false, invite: { ...s.invite, num: null } }),
  autreCode: s => ouvreCode(s, ""),
  embarque: s => ({ ...s, ecran: "invite", ouverte: false, msg: "", embarque: maintenant(), invite: aDebarquer(s) ? { ...s.invite, code: "" } : INIT.invite }),
  revoir: s => ({ ...s, ecran: "invite", ouverte: false, msg: "", embarque: 0 }),
  // x = « attente » : on renonce à embarquer, sans toucher à la carte d'une partie précédente.
  quitte: (s, x) => ({ ...s, ecran: "accueil", ouverte: false, msg: "", embarque: 0, invite: x === "attente" ? s.invite : INIT.invite }),
  copie: s => { copieLien(lienPartie(s)); return s; },
  partage: s => {
    const url = lienPartie(s), envoi = { title: "Neptune", text: `Rejoins ma partie de Neptune (code ${R.encode(s.g.cfg)})`, url };
    if (!navigator.share) copieLien(url);
    else navigator.share(envoi).catch(e => { if (e.name !== "AbortError") copieLien(url); });
    return s;
  },
  scanne: s => { ouvreScan(); return s; },
  // Partage des scores : x = « partie » ou « toutes », suivi de l'écran de retour.
  scores: (s, x) => { const [quoi, retour] = x.split(":"); return { ...s, ecran: "scores", partage: { quoi, retour, page: 0 }, msg: "" }; },
  pageScores: (s, x) => ({ ...s, partage: { ...s.partage, page: +x }, msg: "" }),
  envoieScores: s => {
    const url = lien(P.encode(P.paquet(partagees(s), G.tous(s))));
    if (!navigator.share) copieLien(url);
    else navigator.share({ title: "Neptune", text: `Scores de Neptune : ${pl(partagees(s).length, "partie")}`, url }).catch(e => { if (e.name !== "AbortError") copieLien(url); });
    return s;
  },
  recupere: s => { ouvreScan(null, true); return s; },
  monQR: s => ({ ...s, ecran: "moi", edite: !s.moi, msg: "" }),
  assieds: s => assied(s, s.moi).s,
  edite: s => ({ ...s, edite: true }),
  enregistre: s => {
    const nom = G.propre(document.getElementById("moi-nom").value).slice(0, 24).trim();
    if (!nom) return { ...s, msg: "Écris ton nom." };
    const moi = { uid: s.moi?.uid ?? uid(), nom }, t = G.identifie(s, s.moi?.nom, moi), ici = G.tous(t).find(j => j.uid === moi.uid);
    const u = { ...t, moi, edite: false, msg: s.ecran === "bienvenue" ? s.suiteMsg ?? "" : "", suiteMsg: "", noms: t.noms.map((n, i) => ici && t.ids[i] === ici.id ? ici.nom : n), ecran: s.ecran === "bienvenue" ? s.suite : s.ecran };
    return s.ecran === "bienvenue" ? attribue(u) : u;
  },
  flashe: s => {
    const v = G.valideTous(s);
    if (v.conflit) return demandeNom(v.s, v.conflit);
    const { moi, joueurs } = v.s, place = moi && (joueurs.some(j => j.uid === moi.uid) || !joueurs.some(j => j.uid)), r = place ? assied(v.s, moi) : { s: v.s, id: null };
    ouvreScan(r.id === null ? [] : [r.id]);
    return r.s;
  },
  finFlash: (s, x) => {
    const ids = x.split(",").filter(Boolean).map(Number), t = roles(G.sansVides(s, R.MIN)), autres = t.joueurs.filter(j => !ids.includes(j.id));
    if (ids.length < R.MIN) return t;
    if (!autres.length) return G.attable(t, ids);
    return { ...t, dlg: { a: "gardeFlashes", x, titre: "Qui joue ?", texte: `Déjà à la table, sans avoir été ${autres.length > 1 ? "flashés" : "flashé"} : ${autres.map(j => j.nom).join(", ")}.`, ok: "Seulement ceux que j'ai flashés", non: { a: "ferme", x: "", ok: "Garder tout le monde" } } };
  },
  gardeFlashes: (s, x) => roles(G.attable(s, x.split(",").map(Number)))
};
// Le lien de partage ouvre toujours une version publique : celle-ci si elle est hébergée hors cadre, sinon l'adresse officielle.
const ADRESSE = "https://frduchazaud.github.io/neptune/";
const lien = partage => { try { if (window.top === window && location.protocol === "https:") return `${location.origin}${location.pathname}#${partage}`; } catch { /* dans un cadre */ } return `${ADRESSE}#${partage}`; };
const uidsPartie = s => s.ids.map(id => G.tous(s).find(j => j.id === id)?.uid);
const lienPartie = (s, noms = s.noms, uids = uidsPartie(s)) => lien(R.encodePartage(R.encode(s.g.cfg), noms, uids));
const dit = msg => { S = { ...S, msg }; peint(); };
const copieLien = url => (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(() => dit("Lien copié."), () => dit("Copie refusée par le navigateur : montre le QR code ou dicte le code."));
// Au-delà de 69 modules de côté (version 13), un QR code se lit mal sur un écran de téléphone : on y met le code sans les noms.
const QR_MAX = 69;
const matrice = texte => { const q = qrcode(0, "M"); q.addData(texte); q.make(); return q; };
const qrPartie = s => {
  // Du plus complet au plus court : noms et identifiants, noms seuls, identifiants seuls.
  const essai = (noms, uids) => { try { const q = matrice(lienPartie(s, noms, uids)); return q.getModuleCount() <= QR_MAX ? { q, noms: !!noms } : null; } catch { return null; /* texte trop long pour un QR code */ } };
  return essai(s.noms, uidsPartie(s)) ?? essai(s.noms, []) ?? essai(null, uidsPartie(s)) ?? { q: matrice(lienPartie(s, null, [])), noms: false };
};
// Scores à partager, et leur découpage en QR codes. La correction d'erreurs est réduite (L) : ces codes s'affichent sur un écran, sans salissure.
// Une partie trop longue pour QR_MAX a droit à un code plus dense, jusqu'à QR_DENSE ; au-delà, seul le lien la contient.
const QR_DENSE = 97;
const partagees = s => s.partage.quoi === "partie" ? s.journal.filter(p => p.cle === s.cle) : s.journal;
const matriceScores = (s, lot, max, page = 1, total = 1) => {
  try { const q = qrcode(0, "L"); q.addData(lien(P.encode(P.paquet(lot, G.tous(s), page, total)))); q.make(); return q.getModuleCount() <= max ? q : null; } catch { return null; }
};
const lotsScores = s => P.lots(partagees(s), lot => !!matriceScores(s, lot, QR_MAX)).slice(0, 255);
// avant = bilan des QR codes déjà lus dans la même série.
const ajouteScores = (s, paquet, avant = { ajoutees: 0, deja: 0 }) => {
  const x = P.importe(s, paquet), r = { s: x.s, ajoutees: avant.ajoutees + x.ajoutees, deja: avant.deja + x.deja }, n = r.ajoutees;
  // Une partie reçue, à laquelle on a participé et plus récente que toutes celles connues ici, préremplira la prochaine.
  const vue = Math.max(s.joueeLe ?? 0, s.connue?.date ?? 0, ...s.journal.map(P.dateDe)), p = r.s.journal.at(-1), moi = G.soi(G.tous(r.s), s.moi);
  if (x.ajoutees && p && moi && P.dateDe(p) > vue && p.ids.includes(moi.id)) r.s = { ...r.s, connue: { date: P.dateDe(p), ids: p.ids } };
  // Le score de la partie rejointe est arrivé : on a débarqué. Deux minutes de marge pour des horloges mal accordées.
  if (x.ajoutees && s.invite.num !== null && paquet.parties.some(p => p.date > (s.invite.depuis ?? 0) - 120)) r.s = { ...r.s, invite: INIT.invite };
  if (x.ajoutees && s.embarque && paquet.parties.some(p => p.date > s.embarque - 120)) r.s = { ...r.s, embarque: 0 };
  return { ...r, msg: n ? `${pl(n, "partie")} ajoutée${n > 1 ? "s" : ""}${r.deja ? `, ${r.deja} déjà connue${r.deja > 1 ? "s" : ""}` : ""}.` : r.deja > 1 ? "Ces parties sont déjà dans le rôle d'équipage." : "Cette partie est déjà dans le rôle d'équipage." };
};
const dessineQR = (q, nom = "QR code de la partie") => {
  const n = q.getModuleCount(), xs = Array.from({ length: n }, (_, i) => i);
  const d = xs.flatMap(y => xs.filter(x => q.isDark(y, x)).map(x => `M${x + 4} ${y + 4}h1v1h-1z`)).join("");
  return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="${esc(nom)}" shape-rendering="crispEdges"><path d="M0 0h${n + 8}v${n + 8}H0z" fill="#fff"/><path d="${d}" fill="#062a3d"/></svg>`;
};

/* ---------- Vues ---------- */
// Libellés des trois entrées de l'accueil, cités dans plusieurs textes.
const ENTREES = { jouer: "Enrôler son équipage pour appareiller", rejoindre: "Embarquer dans une partie existante", moi: "Se présenter au commandant pour embarquer" };
const champNom = (s, lab, ok) => `<label for="moi-nom">${lab}</label><input type="text" id="moi-nom" value="${esc(s.moi?.nom ?? "")}" maxlength="24" autocomplete="nickname" enterkeyhint="done" data-entree="enregistre">${message(s)}${bouton("enregistre", ok, "", "go")}`;
const bouton = (a, txt, x = "", c = "", plus = "") => `<button type="button" id="b-${a}-${esc(x)}" data-a="${a}" data-x="${esc(x)}" class="${c}" ${plus}>${txt}</button>`;
const FLECHE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICONE_QR = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6zM14 14h2v2h-2zM19 14h2v1h-2zM17 18h1v1h-1zM14 20h1v1h-1zM20 19h1v2h-1z" fill="currentColor" stroke-width="1"/></svg>`;
const barre = (titre, retour = "accueil", droite = "") => `<div class="bar">${bouton("va", `${FLECHE}<span>Retour</span>`, retour, "lien retour")}<span role="heading" aria-level="1">${titre}</span>${droite}</div>`;
const inter = (a, x, on, titre, txt, off) => `<label class="sw${off ? " off" : ""}"><input type="checkbox" role="switch" id="i-${a}-${x}" data-a="${a}" data-x="${x}" ${on ? "checked" : ""} ${off ? "disabled" : ""}><span><b>${titre}</b><small>${txt}</small></span></label>`;
const pas = (lab, val, moins, plus, a) => `<div class="row"><span class="x">${lab}</span><span class="step">${bouton(a, "−", moins, "", `aria-label="Moins : ${lab}"`)}<b>${val}</b>${bouton(a, "+", plus, "", `aria-label="Plus : ${lab}"`)}</span></div>`;
const message = s => s.msg ? `<p role="status">${esc(s.msg)}</p>` : "";
// Le visage suit le joueur (son identifiant), pas sa place à table.
const tete = (s, i, role) => portrait((s.ids[i] ?? i + 1) - 1, role);
const grille = (s, is, a) => `<div class="grid">${is.map(i => bouton(a, `${tete(s, i)}<span>${nomDe(s, i)}</span>`, i)).join("")}</div>`;

// Carte dont le mot est affiché : la toucher fait la même chose que le bouton placé dessous, décrit une seule fois.
const carteOuverte = (contenu, a, texte, x = "") => `<div class="carte" id="carte" tabindex="-1" data-a="${a}" data-x="${x}">${contenu}</div>${bouton(a, texte, x, "go")}`;
const secret = (g, i, nom) => {
  const m = R.motDe(g.d, i), d = g.d, c = R.autre(d, "encordes", i), e = R.autre(d, "corsaires", i);
  const ps = [
    c !== undefined && `<b>Encordés</b> : tu es lié à ${nom(c)}. Si l'un tombe, l'autre aussi.`,
    e !== undefined && `<b>Corsaires</b> : ton rival est ${nom(e)}. Le premier éliminé perd 2 points, l'autre en gagne 2.`,
    ...R.SPECIAUX.filter(s => s.nb === 1 && R.a(d, s.id, i)).map(s => `<b>${s.nom}</b>. ${s.txt}`)
  ].filter(Boolean);
  return `${m === null ? `${portrait(i, "naufrage")}<span class="mot">Tu es Naufragé</span><span>Tu n'as pas de mot. Écoute, improvise, et devine celui des Marins.</span>` : `<span>Ton mot secret</span><span class="mot">${esc(m)}</span>`}${ps.map(p => `<span class="pouvoir">${p}</span>`).join("")}`;
};

// Tout bouton qui ouvre le lecteur de QR codes passe par ici : il porte toujours l'icône.
const lecteur = (action, texte, cls = "") => bouton(action, `<span>${texte}</span>${ICONE_QR}`, "", `${cls} avecicone`.trim());
const saisieCode = s => `<label for="code">Demande-le à la personne qui a lancé la partie.</label><input type="text" id="code" value="${esc(s.invite.code)}" placeholder="XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" data-entree="rejoint">${message(s)}${bouton("rejoint", "Rejoindre", "", "go")}`;
// Ligne du propriétaire de ce téléphone, surlignée dans les tableaux de scores.
const SOI = ' class="soi" aria-current="true"';
const debarque = () => lecteur("recupere", "Débarquer et récupérer le score");
const VUES = {
  bienvenue: s => `<h1>Neptune</h1>${scene}<section class="panel"><h2>Qui monte à bord ?</h2>${champNom(s, "Ton nom, ton prénom ou ton surnom. Ce téléphone s'en souviendra.", "Monter à bord")}</section>`,

  accueil: s => `<h1>Neptune</h1><p style="font-size:min(17px,calc((100vw - 32px)*.0465))">Un mot secret chacun. Un intrus parmi vous.<br>Décrivez. Bluffez. Votez.</p>${scene}<div class="nuit"></div>
    ${s.g && !s.g.fin ? `<div class="encours">${bouton("va", "Reprendre la partie", s.reprise || "tour", "go reprend")}${bouton("demande", "Abandonner le navire", "abandon")}</div>` : ""}
    ${aDebarquer(s) ? `<div class="encours">${bouton("revoir", "Revoir ma carte")}${debarque()}</div>` : ""}
    <div class="trio">${bouton("va", ENTREES.jouer, "reglages", "go")}${bouton("va", ENTREES.rejoindre, "invite", "go")}${bouton("monQR", `<span>${ENTREES.moi}</span>${ICONE_QR}`, "", "go avecicone")}</div>
    <div class="bord">${PAVILLON}<div><p class="mot ${tailleNom(s.moi?.nom ?? "")}">${esc(s.moi?.nom ?? "")}</p><p class="mot">sur le bord !</p></div>${MATELOT}</div>
    ${bouton("va", "Rôle d'équipage", "classement")}
    <div class="row pied">${bouton("va", "Règles", "regles", "lien")}${bouton("va", "Mes mots", "mots", "lien")}</div>
    <p class="pied"><small>De 3 à ${R.MAX} joueurs, ${PAIRES.length} paires de mots, sans publicité ni achat.</small></p>`,

  reglages: s => {
    const n = s.joueurs.length, c = reglage(s);
    return `${barre("Nouvelle partie")}
    <section class="panel"><h2>Joueurs</h2>${lecteur("flashe", "Flasher les joueurs", "go")}
      <p><small>Chacun touche « ${ENTREES.moi} » sur son téléphone. Flashe les QR codes dans l'ordre de la table : les noms se remplissent seuls.</small></p>${!s.moi || s.joueurs.some(j => j.uid === s.moi.uid) ? "" : bouton("assieds", `M'ajouter (${esc(s.moi.nom)})`, "", "", n >= R.MAX && !s.joueurs.some(G.anonyme) ? "disabled" : "")}
      ${pas("Nombre de joueurs", n, "-1", "1", "taille")}
      <p id="aide-ordre"><small>Glisse la poignée pour placer les joueurs dans l'ordre de la table.</small></p>
      <ul class="names" id="liste">${s.joueurs.map((j, i) => `<li><button type="button" class="poignee" id="p-${j.id}" data-poignee="${i}" aria-label="Déplacer ${esc(j.nom)}, place ${i + 1} sur ${n}. Flèches haut et bas." aria-describedby="aide-ordre"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/></svg></button>${portrait(j.id - 1)}<input type="text" id="nom-${j.id}" data-nom="${j.id}" value="${esc(j.nom)}" maxlength="24" aria-label="Nom du joueur ${i + 1}" autocomplete="off" enterkeyhint="next">${bouton("retire", "×", j.id, "", `aria-label="Retirer ${esc(j.nom)}" ${n <= R.MIN ? "disabled" : ""}`)}</li>`).join("")}</ul>
      <div class="row wrap">${bouton("taille", "Ajouter un joueur", "+1", "", n >= R.MAX ? "disabled" : "")}${bouton("melange", "Mélanger l'ordre")}</div>
      ${s.absents.length ? `<h3>Joueurs connus</h3><p><small>Touche un nom pour l'ajouter à la table.</small></p><div class="chips">${[...s.absents].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map(j => bouton("rappelle", `+ ${esc(j.nom)}`, j.id, "", n >= R.MAX && !s.joueurs.some(G.anonyme) ? "disabled" : "")).join("")}</div>` : ""}</section>
    <section class="panel"><h2>Rôles</h2><div><div class="row"><span class="x">${s.surprise ? "<b>Marins</b>" : "Marins"}</span>${s.surprise ? "" : `<span class="step"><b>${n - c.u - c.w}</b></span>`}</div><p><small>Ils ont tous le même mot. Ils le décrivent assez pour se reconnaître, sans le dévoiler aux intrus. Ils gagnent quand tous les intrus sont éliminés.</small></p></div>
      ${[["Sirènes", c.u, "u", "Leur mot est proche de celui des Marins. Elles ne savent pas qu'elles sont des intruses : c'est en écoutant les autres qu'elles le devinent."], ["Naufragés", c.w, "w", "Ils n'ont pas de mot, et ils le savent. Ils improvisent pour passer inaperçus. Éliminés, ils gagnent quand même s'ils devinent le mot des Marins."]].map(([nom, k, r, txt]) => `<div>${s.surprise ? `<b>${nom}</b>` : pas(nom, k, `${r}:-1`, `${r}:1`, "role")}<p><small>${txt}</small></p></div>`).join("")}
      <p><small>Sirènes et Naufragés gagnent ensemble quand il ne reste qu'un seul Marin.${s.surprise ? "" : ` À ${n} joueurs, il y a au plus ${pl(R.maxIntrus(n), "intrus")}.`}</small></p>
      ${inter("option", "surprise", s.surprise, "Répartition surprise", "Personne ne sait combien il y a d'intrus.")}
      ${inter("option", "protege", s.protege, "Le Naufragé n'ouvre pas la partie", "Le premier joueur est tiré au sort parmi ceux qui ont un mot.")}</section>
    <section class="panel"><h2>Rôles spéciaux</h2>${R.SPECIAUX.map(p => inter("special", p.id, s.sp.includes(p.id) && n >= p.min, p.nom, p.txt + (n < p.min ? ` Dès ${p.min} joueurs.` : ""), n < p.min)).join("")}</section>
    <section class="panel"><h2>Mots</h2><p>${inedites(s).length} paires inédites sur ${reserve(s).length}</p>
      <div class="chips">${MOTS.map(([t]) => bouton("theme", t, t, "", `aria-pressed="${s.themes.includes(t)}"`)).join("")}${s.mots.length ? bouton("option", `Mes mots (${s.mots.length})`, "perso", "", `aria-pressed="${s.perso && !s.multi}" ${s.multi ? "disabled" : ""}`) : ""}</div>
      ${bouton("tous", s.themes.length === MOTS.length ? "Tout désélectionner" : "Tout sélectionner", "", "lien")}</section>
    <section class="panel"><h2>Téléphones</h2>${inter("option", "multi", s.multi, "Chacun sur son téléphone", "Un QR code à scanner affiche la carte de chacun sur son écran. Tes mots personnels sont alors exclus.")}</section>
    ${message(s)}${bouton("lance", "Distribuer les mots", "", "go")}`;
  },

  donne: s => {
    const g = s.g, voirCarte = (i, a, texte) => s.ouverte
      ? carteOuverte(`<h3>${nomDe(s, i)}</h3>${secret(g, i, k => nomDe(s, k))}`, a, texte)
      : `<button type="button" class="carte" id="carte" data-a="voir">${tete(s, i)}<h2>${nomDe(s, i)}</h2><span>Prends le téléphone, puis touche la carte à l'abri des regards.</span></button>`;
    if (!s.multiG) return `${barre(`Carte ${s.carte + 1} sur ${g.cfg.n}`)}${voirCarte(s.carte, "suivante", s.carte + 1 < g.cfg.n ? "Cacher et passer au suivant" : "Cacher et commencer")}`;
    if (s.choix != null) return `${barre("Carte", "donne")}${voirCarte(s.choix, "referme", "Cacher et revenir au code")}${s.ouverte ? "" : bouton("referme", "Cacher et revenir au code")}`;
    const code = R.encode(g.cfg), { q, noms } = qrPartie(s);
    return `${barre("Chacun sur son téléphone")}<section class="panel" style="text-align:center"><p>Scanne ce QR code avec l'appareil photo de chaque téléphone.</p>${dessineQR(q)}<div class="code">${code}</div>${bouton("partage", "Partager la partie", "", "go")}${bouton("copie", "Copier le lien")}${message(s)}<p><small>Chaque joueur reconnu arrive directement sur sa carte. Les autres touchent ${noms ? "leur nom" : "leur numéro : il y a trop de noms pour un QR code lisible, mais le lien partagé les contient"}. On peut aussi saisir le code dans « ${ENTREES.rejoindre} ».</small></p></section>
      <section class="panel"><h2>Numéros</h2><p>Touche un nom pour voir sa carte sur ce téléphone.</p><div class="grid">${s.noms.map((_, i) => bouton("regarde", `<span class="num" style="font-size:28px">${i + 1}</span><span>${nomDe(s, i)}</span>`, i)).join("")}</div></section>${bouton("va", "Tout le monde a vu son mot", "tour", "go")}`;
  },

  tour: s => {
    const g = s.g, { ordre, scaphandrier } = R.parole(g, s.protegeG), v = R.enVie(g), u = v.filter(i => g.d.roles[i] === "sirene").length, w = v.filter(i => g.d.roles[i] === "naufrage").length;
    const j = g.d.speciaux.amiral, f = g.d.speciaux.hollandais?.filter(i => !g.vivants[i]) || [];
    return `${barre(`Tour ${g.tour}`, "accueil", bouton("demande", "Autres mots", "donne", "lien"))}
    <div class="row">${tete(s, ordre[0])}<div class="x"><h2>${nomDe(s, ordre[0])} commence</h2><p>Chacun décrit son mot en un mot ou une courte phrase, puis débattez.</p></div></div>
    <section class="panel"><h3>Ordre de parole</h3><ol class="ordre">${ordre.map(i => `<li>${nomDe(s, i)}</li>`).join("")}</ol></section>
    <section class="panel"><p><b>${pl(v.length, "joueur")} en jeu.</b> ${s.cache ? "Nombre d'intrus inconnu." : `Il reste ${pl(u, "Sirène")} et ${pl(w, "Naufragé")}.`}</p>
      ${scaphandrier !== null ? `<p class="pouvoir"><b>Scaphandrier : ${nomDe(s, scaphandrier)}</b> mime son mot sans parler ce tour-ci.</p>` : ""}
      ${j ? `<p class="pouvoir"><b>Amiral : ${nomDe(s, j[0])}</b> tranche les égalités.</p>` : ""}
      ${f.map(i => `<p class="pouvoir"><b>Hollandais volant : ${nomDe(s, i)}</b> débat et vote encore.</p>`).join("")}</section>
    <div class="fill"></div>${s.multiG ? bouton("va", "Revoir le QR code et les numéros", "donne", "lien") : ""}${bouton("va", "Passer au vote", "vote", "go")}`;
  },

  vote: s => {
    const g = s.g, v = R.enVie(g), j = g.d.speciaux.amiral;
    if (g.renvoi !== null) return `<h2>Ressac !</h2><p>Les votes contre ${nomDe(s, g.renvoi)} se retournent contre leurs auteurs. Recomptez : qui a maintenant le plus de votes ?</p>${grille(s, v.filter(i => i !== g.renvoi), "designe")}${bouton("annule", "Annuler", "", "lien")}`;
    const eg = s.mode === "egalite";
    return `${barre("Vote", "tour")}<h2>${eg ? "Égalité" : "Qui est éliminé ?"}</h2>
    <p>${eg ? (j ? `${nomDe(s, j[0])}, Amiral, décide. Touchez le joueur choisi.` : "Touchez le perdant d'un pierre-feuille-ciseaux, ou refaites un tour de description.") : "À trois, pointez tous un suspect. Touchez ensuite celui qui a le plus de votes."}</p>
    ${grille(s, v, "designe")}${eg ? (j ? "" : bouton("departage", "Refaire un tour de description")) : bouton("egalite", "Il y a égalité")}`;
  },

  bilan: s => {
    const g = s.g, avant = s.passe.at(-1), neufs = avant ? g.sortis.slice(avant.sortis.length) : [], x = g.attente[0], annuler = bouton("annule", "Annuler la dernière action", "", "lien");
    const infos = neufs.map(i => `<div class="row">${tete(s, i, g.d.roles[i] === "marin" ? "" : g.d.roles[i])}<div class="x"><h2>${nomDe(s, i)}</h2><p>était <b>${LIB[g.d.roles[i]]}</b>${R.autre(g.d, "encordes", i) !== undefined ? `, encordé à ${nomDe(s, R.autre(g.d, "encordes", i))}` : ""}.</p></div></div>`).join("");
    const suite = x?.t === "devine" ? `<section class="panel"><h2>Dernière chance</h2><label for="essai">${nomDe(s, x.i)}, quel est le mot des Marins ?</label><input type="text" id="essai" autocomplete="off" maxlength="60" data-entree="devine">${bouton("devine", "Proposer ce mot", "", "go")}</section>`
      : x?.t === "kraken" ? `<section class="panel"><h2>Le Kraken</h2><p>${nomDe(s, x.i)} entraîne quelqu'un vers le fond. Qui ?</p>${grille(s, R.enVie(g), "designe")}</section>`
      : `<p>La partie continue avec ${pl(R.enVie(g).length, "joueur")}.</p>${bouton("continue", "Tour suivant", "", "go")}`;
    return `${barre("Élimination")}${infos}${message(s)}${suite}${annuler}`;
  },

  fin: s => {
    const g = s.g, f = g.fin, pts = R.points(g), titre = { marins: "Les Marins gagnent", intrus: "Les intrus gagnent", naufrage: `${nomDe(s, f.gagnants[0])} a deviné` }[f.camp];
    const joueur = i => G.tous(s).find(j => j.id === s.ids[i]);
    const fs = Elo.fiches(s.journal), compte = s.journal.at(-1)?.cle === s.cle && s.cle, f0 = i => fs[s.ids[i]], cote = i => f0(i)?.elo ?? Elo.DEPART;
    // Tri choisi par les en-têtes ; à égalité, la meilleure cote ELO d'abord, puis l'ordre de la table.
    const tri = s.tri ?? TRI, critere = i => tri.par === "elo" ? cote(i) : pts[i];
    const ordre = s.noms.map((_, i) => i).sort((a, b) => tri.sens * (critere(a) - critere(b)) || cote(b) - cote(a) || a - b);
    const entete = (par, nom) => { const actif = tri.par === par, bas = tri.sens < 0; return `<th scope="col"${actif ? ` aria-sort="${bas ? "descending" : "ascending"}"` : ""}>${bouton("trie", `${nom}<svg viewBox="0 0 10 10" aria-hidden="true">${actif ? `<path d="${bas ? "M1 3h8L5 8z" : "M1 7h8L5 2z"}" fill="currentColor"/>` : ""}</svg>`, par)}</th>`; };
    // Écart entre les deux cotes telles qu'elles s'affichent, pour que l'addition tombe juste à l'écran.
    const ecart = i => { const f = compte && f0(i); return f ? Math.round(f.elo) - Math.round(f.elo - f.variation) : null; };
    const soi = G.soi(G.tous(s), s.moi)?.id;
    const teinte = x => x > 0 ? "plus" : x < 0 ? "moins" : "";
    const role = f.camp === "marins" ? "" : g.d.roles[f.gagnants[0]];
    return `${barre("Fin de partie")}<div class="row">${f.gagnants.slice(0, 3).map(i => tete(s, i, role)).join("")}</div><h2 style="font-size:42px">${titre}</h2>
    <section class="panel"><div class="duo"><div>Marins<div class="mot">${esc(g.d.marin)}</div></div><div>Sirènes<div class="mot">${esc(g.d.sirene)}</div></div></div>
      <table class="score"><thead><tr><th colspan="2" scope="col">Joueur</th>${entete("points", "Points")}${entete("elo", "ELO")}</tr></thead><tbody>${ordre.map(i => `<tr${soi !== undefined && s.ids[i] === soi ? SOI : ""}><td>${tete(s, i, g.d.roles[i] === "marin" ? "" : g.d.roles[i])}</td><th scope="row">${nomDe(s, i)}<small>${LIB[g.d.roles[i]]}</small></th><td class="num ${teinte(pts[i])}">${signe(pts[i])}</td><td class="num">${joueur(i) ? Math.round(cote(i)) : "–"}${ecart(i) === null ? "" : `<small class="${teinte(ecart(i))}">${signe(ecart(i))}</small>`}</td></tr>`).join("")}</tbody></table>
      ${bouton("va", "Voir le rôle d'équipage", "classement", "lien")}</section>
    ${s.journal.some(p => p.cle === s.cle) ? `<div class="encours">${bouton("scores", `<span>Partager le score de cette partie</span>${ICONE_QR}`, "partie:fin", "avecicone")}${bouton("scores", `<span>Partager les scores de toutes les dernières parties</span>${ICONE_QR}`, "toutes:fin", "avecicone")}</div>` : ""}
    ${message(s)}${bouton("lance", "Rejouer avec d'autres mots", "", "go")}<div class="row wrap">${bouton("va", "Changer les réglages", "reglages")}${bouton("annule", "Annuler la dernière action", "", "lien")}</div>`;
  },

  moi: s => {
    const { moi } = s;
    if (!moi || s.edite) return `${barre("Mon QR code")}<section class="panel"><h2>Ton nom</h2>${champNom(s, "Il change aussi dans le rôle d'équipage de ce téléphone.", "Enregistrer")}</section>`;
    return `${barre("Mon QR code")}<section class="panel" style="text-align:center"><h2>${esc(moi.nom)}</h2>${dessineQR(matrice(lien(G.encodeBadge(moi))), `QR code de ${moi.nom}`)}<p>Montre-le à la personne qui crée la partie : elle le flashe et tu es dans la liste.</p>${bouton("embarque", "Aller à la partie en cours", "", "go")}${bouton("edite", "Changer de nom")}</section><p><small>Ce QR code contient ton nom et un identifiant tiré au hasard, qui te fait garder tes scores même si tu changes de nom.</small></p>`;
  },

  scores: s => {
    const ps = partagees(s), { quoi, retour } = s.partage, tete = barre(quoi === "partie" ? "Score de la partie" : "Scores", retour);
    if (!ps.length) return `${tete}<section class="panel"><p>Aucune partie terminée à partager.</p></section>`;
    const ls = lotsScores(s), i = Math.min(s.partage.page, ls.length - 1), lot = ls[i], q = matriceScores(s, lot, QR_DENSE, i + 1, ls.length);
    const jour = p => new Date(P.dateDe(p) * 1000).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    return `${tete}<section class="panel" style="text-align:center"><h2>${ls.length > 1 ? `QR code ${i + 1} sur ${ls.length}` : pl(ps.length, "partie")}</h2>
      <p>${lot.length > 1 ? `${lot.length} parties, du ${jour(lot[0])} au ${jour(lot.at(-1))}` : `Partie du ${jour(lot[0])}`}</p>
      ${q ? dessineQR(q, "QR code des scores") : "<p>Il y a trop de joueurs pour un QR code lisible. Envoie le lien : il contient tout.</p>"}
      ${ls.length > 1 ? `<div class="duo">${bouton("pageScores", "Précédent", i - 1, "", i ? "" : "disabled")}${bouton("pageScores", "Suivant", i + 1, "", i < ls.length - 1 ? "" : "disabled")}</div>` : ""}
      ${bouton("envoieScores", ps.length > 1 ? `Envoyer un lien avec les ${ps.length} parties` : "Envoyer le lien", "", "go")}${message(s)}</section>
    <p><small>Flashe ${ls.length > 1 ? "chaque QR code" : "ce QR code"} avec l'autre téléphone : ${ps.length > 1 ? "les parties s'ajoutent" : "la partie s'ajoute"} à son rôle d'équipage. Une partie déjà reçue n'est jamais comptée deux fois.</small></p>`;
  },

  invite: s => {
    const { cfg, num, noms } = s.invite, nom = k => noms ? esc(noms[k]) : `joueur ${k + 1}`;
    if (embarque(s)) return `${barre("Partie en cours")}<section class="panel"><h2>Ton mot</h2><p>Quand le commandant a distribué les cartes, son téléphone affiche un QR code. Flashe-le pour recevoir ton mot.</p>${lecteur("scanne", "Flasher mon mot", "go")}<details class="saisie"${s.msg ? " open" : ""}><summary>Saisir le code à la place</summary>${saisieCode(s)}</details></section>
      ${debarque()}${aDebarquer(s) ? bouton("revoir", "Revoir ma carte précédente") : ""}${bouton("quitte", "Quitter la partie", "attente")}
      <p><small>Le score se récupère une fois la partie terminée : le commandant touche « Partager le score de cette partie », puis tu flashes son QR code.</small></p>`;
    if (!cfg) return `${barre("Rejoindre")}<section class="panel"><h2>Scanner</h2><p>Vise le QR code affiché sur le téléphone principal.</p>${lecteur("scanne", "Scanner un QR code", "go")}</section><section class="panel"><h2>Saisir le code</h2>${saisieCode(s)}</section>`;
    const g = R.partie(cfg);
    if (num === null) return `${barre("Rejoindre")}<h2>${noms ? "Qui es-tu ?" : "Quel est ton numéro ?"}</h2><p>${noms ? "Touche ton nom pour recevoir ta carte." : "Il est affiché à côté de ton nom sur le téléphone principal."}</p><div class="grid">${Array.from({ length: cfg.n }, (_, i) => bouton("numero", noms ? `<b>${esc(noms[i])}</b>` : `<span class="num" style="font-size:30px">${i + 1}</span>`, i)).join("")}</div>${bouton("autreCode", "Saisir un autre code", "", "lien")}`;
    return `${barre(noms ? nom(num) : `Joueur ${num + 1}`)}${s.ouverte ? carteOuverte(secret(g, num, nom), "va", "Cacher", "invite") : `<button type="button" class="carte" id="carte" data-a="voir">${portrait(num)}<h2>Ta carte</h2><span>Touche pour voir ton mot à l'abri des regards.</span></button>`}
      ${debarque()}${bouton("demande", "Quitter la partie", "quitte")}<p><small>Les votes et les éliminations se font sur le téléphone principal. Une fois la partie terminée, touche-y « Partager le score de cette partie », puis flashe ici le QR code affiché.</small></p>
      ${bouton("autreNum", noms ? "Changer de joueur" : "Changer de numéro", "", "lien")}`;
  },

  classement: s => {
    const xs = Elo.classement(G.tous(s).filter(G.classe), s.journal), cotes = xs.filter(j => j.fiche);
    const reste = G.tous(s).filter(j => !G.classe(j) && !G.provisoire(j)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const croix = j => bouton("demande", "×", j.id, "", `aria-label="Supprimer ${esc(j.nom)}"`);
    const chiffre = (nom, v) => `<div><dt>${nom}</dt><dd>${v}</dd></div>`;
    const fiche = ({ fiche: f, ...j }) => `<dl>${chiffre("Points au total", j.pts)}${j.pts !== f.pts ? chiffre("Dont avant l'ELO", j.pts - f.pts) : ""}${chiffre("Moyenne par partie", virgule(f.pts / f.parties))}${chiffre("Parties", f.parties)}${chiffre("Victoires", `${f.victoires} (${taux(f.victoires, f.parties)})`)}
      ${chiffre("Dernière variation", signe(f.variation))}${chiffre("Meilleur ELO", Math.round(f.meilleur))}${chiffre("Série en cours", pl(Math.abs(f.serie), f.serie > 0 ? "victoire" : "défaite"))}${Object.keys(LIB).filter(r => f.roles[r]).map(r => chiffre(`Victoires en ${LIB[r]}`, `${f.roles[r][1]} sur ${f.roles[r][0]}`)).join("")}</dl>`;
    const soi = G.soi(G.tous(s), s.moi)?.id;
    const ligne = j => `<details${j.id === soi ? SOI : ""}><summary><b class="num rang">${j.rang ?? "–"}</b>${portrait(j.id - 1)}<span class="x"><b>${esc(j.nom)}</b><small>${j.fiche ? `${pl(j.pts, "pt")}, moy. ${virgule(j.fiche.pts / j.fiche.parties)}<br>${pl(j.fiche.parties, "partie")}, ${taux(j.fiche.victoires, j.fiche.parties)} gagnées` : `${pl(j.pts, "point")}, ELO dès la prochaine partie`}</small></span><span class="num">${j.fiche ? Math.round(j.fiche.elo) : "–"}</span></summary>${j.fiche ? fiche(j) : ""}${bouton("demande", "Supprimer ce joueur", j.id, "lien")}</details>`;
    return `${barre("Rôle d'équipage", s.g?.fin ? "fin" : "accueil")}
    ${cotes.length ? `<ol class="podium" aria-label="Podium">${[1, 0, 2].filter(i => cotes[i]).map(i => `<li class="m${i}"><span>${esc(cotes[i].nom)}</span>${portrait(cotes[i].id - 1)}<b class="num">${Math.round(cotes[i].fiche.elo)}</b></li>`).join("")}</ol>` : ""}
    ${message(s)}${xs.length ? `<section class="panel"><p><small>Touche un joueur pour voir toutes ses statistiques.</small></p><div class="ladder">${xs.map(ligne).join("")}</div>
      ${bouton("demande", "Remettre le rôle d'équipage à zéro", "zero", "lien")}</section>`
      : `<section class="panel"><p>Aucune partie terminée pour l'instant. Chaque joueur part de ${Elo.DEPART}, puis son ELO évolue à chaque partie.</p>${bouton("va", ENTREES.jouer, "reglages", "go")}</section>`}
    <div class="encours">${bouton("scores", `<span>Partager via QR code</span>${ICONE_QR}`, "toutes:classement", "avecicone", s.journal.length ? "" : "disabled")}${lecteur("recupere", "Recevoir via QR code")}</div>
    ${reste.length ? `<section class="panel"><h3>Pas encore classés</h3><ul class="names">${reste.map(j => `<li>${portrait(j.id - 1)}<span style="flex:1">${esc(j.nom)}</span>${croix(j)}</li>`).join("")}</ul></section>` : ""}
    <section class="panel"><h3>Comment l'ELO est calculé</h3><ul class="rg"><li>Chaque joueur part de ${Elo.DEPART}.</li><li>Une partie compte comme un duel entre chaque gagnant et chaque perdant. Les gagnants ne s'affrontent pas entre eux, les perdants non plus.</li><li>Battre un joueur mieux coté rapporte plus. Perdre contre lui coûte moins.</li><li>Une partie fait varier l'ELO de ${Elo.K} points au plus. Ce que les uns gagnent, les autres le perdent.</li><li>Les points de partie n'entrent pas dans le calcul.</li></ul></section>
    <p><small>Les joueurs et leurs résultats sont enregistrés dans ce navigateur, sur ce téléphone.</small></p>`;
  },

  mots: s => `${barre("Mes mots")}<section class="panel"><h2>Ajouter des paires</h2><label for="lot">Une paire par ligne, au format « mot / mot ».</label><textarea id="lot" placeholder="Raclette / Fondue"></textarea>${message(s)}${bouton("ajoute", "Ajouter", "", "go")}</section>
    ${s.mots.length ? `<section class="panel"><h2>${pl(s.mots.length, "paire")}</h2><ul class="names">${s.mots.map((m, i) => `<li><span style="flex:1">${esc(m[0])} / ${esc(m[1])}</span>${bouton("oublie", "×", i, "", `aria-label="Supprimer ${esc(m.join(" / "))}"`)}</li>`).join("")}</ul></section>` : ""}
    <p>Tes paires restent dans ce navigateur. Le jeu contient déjà ${PAIRES.length} paires.</p>`,

  parametres: s => `${barre("Paramètres", s.avant ?? "accueil")}<section class="panel"><h2>Données du jeu</h2><p>Ce navigateur garde :</p>
    <ul class="rg"><li>${s.moi ? `ton nom, <b>${esc(s.moi.nom)}</b>, et ton QR code` : "aucun nom"}</li><li>${(n => `${pl(n, "joueur")} connu${n > 1 ? "s" : ""}`)(G.tous(s).filter(j => !G.provisoire(j)).length)}</li><li>${pl(s.journal.length, "partie")} dans le rôle d'équipage</li><li>${pl(s.mots.length, "paire")} de mots personnels</li>${s.g && !s.g.fin ? "<li>une partie en cours</li>" : ""}</ul>
    ${bouton("demande", "Supprimer les données du jeu", "tout", "go")}<p><small>Seul ce navigateur est concerné. Les autres téléphones gardent leurs données.</small></p></section>`,

  regles: () => `${barre("Règles")}<section class="panel"><h2>Les rôles</h2><ul class="rg"><li><b>Marins</b> : ils ont tous le même mot.</li><li><b>Sirènes</b> : leur mot est proche de celui des Marins. Elles ignorent qu'elles sont des intruses.</li><li><b>Naufragés</b> : ils n'ont aucun mot et doivent improviser.</li></ul></section>
    <section class="panel"><h2>Un tour</h2><ul class="rg"><li>Le premier joueur est tiré au sort une seule fois par partie. La parole suit ensuite l'ordre de la table, en anneau.</li><li>Il ouvre tous les tours. S'il est éliminé, le joueur suivant encore en jeu prend sa place.</li><li>Chacun décrit son mot, sans le dire et sans être trop évident.</li><li>Débattez : qui ne parle pas de la même chose ?</li><li>Votez. Le joueur éliminé révèle son rôle, jamais son mot.</li><li>Un Naufragé éliminé peut deviner le mot des Marins. S'il trouve, il gagne aussitôt.</li></ul></section>
    <section class="panel"><h2>Gagner</h2><ul class="rg"><li><b>Marins, 2 points chacun</b> : tous les intrus sont éliminés.</li><li><b>Intrus encore en jeu</b> : il ne reste qu'un seul Marin. Sirène, 10 points. Naufragé, 6 points.</li><li><b>Naufragé, 6 points</b> : il devine le mot.</li></ul></section>
    <section class="panel"><h2>Rôles spéciaux</h2><ul class="rg">${R.SPECIAUX.map(p => `<li><b>${p.nom}</b> : ${p.txt}</li>`).join("")}</ul></section>
    <section class="panel"><h2>Licence</h2><p>Application destinée uniquement à un usage privé par la famille de son auteur. Usage interdit aux tiers.</p><p lang="en">This application is intended solely for private use by its author's family. Use by third parties is prohibited.</p></section>`
};

/* ---------- Boucle ---------- */
const app = document.getElementById("app"), dlg = document.getElementById("dlg");
let S = INIT, vu = "", rendu = false;
const EN_JEU = ["donne", "tour", "vote", "bilan"];
// Image d'accueil et salut du marin : joués une seule fois par ouverture, quand ils sont visibles à l'écran. Tout nouveau rendu montre la position finale.
const ANIMES = globalThis.IntersectionObserver ? [".scene", ".bord"] : [];
// Après un rechargement dû à une mise à jour (maj.js), ce qui a déjà été vu n'est pas rejoué.
const dejaVus = (() => { try { const v = sessionStorage.getItem("neptune-vus"); sessionStorage.removeItem("neptune-vus"); return v?.split(",") ?? []; } catch { return []; } })();
let attendus = ANIMES.filter(q => !dejaVus.includes(q)), veille = null, quitte = "", calme = 500; // plus long après la saisie du nom, le temps que le clavier se ferme
globalThis.resteAVoir = () => attendus; // lu par maj.js
// Tenue quand la page est affichée pour de bon : visible, chargée, et sans changement de taille (clavier qui se ferme, écran de lancement) depuis « calme » millisecondes.
const affichee = calme => new Promise(ok => {
  const sources = [[document, "visibilitychange"], [window, "load"], [window, "resize"], [window.visualViewport, "resize"]].filter(([o]) => o);
  // Clavier encore ouvert : la partie visible est nettement plus petite que la page.
  const clavier = () => { const w = window.visualViewport; return !!w && w.height * w.scale < innerHeight * .8; };
  let t = 0, limite = 0; // limite : au bout de 4 secondes à l'écran, on part quand même, pour ne pas laisser la page sombre
  const arme = () => { clearTimeout(t); if (!document.hidden) limite ||= setTimeout(fin, 4000); if (!document.hidden && document.readyState === "complete" && !clavier()) t = setTimeout(fin, calme); };
  const fin = () => { clearTimeout(t); clearTimeout(limite); if (document.hidden) { limite = 0; return; } sources.forEach(([o, e]) => o.removeEventListener(e, arme)); Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => requestAnimationFrame(ok))); };
  sources.forEach(([o, e]) => o.addEventListener(e, arme)); arme();
});
// Le nom et le marin attendent que la page soit allumée ; la grande image continue de bouger en dessous jusqu'à la fin du salut.
const apresImage = () => Promise.all((app.querySelector(".scene.vu~.nuit")?.getAnimations() ?? []).map(a => a.finished));
const ouverture = () => {
  veille?.disconnect(); veille = null;
  // Nom tout juste saisi : l'accueil s'ouvre avec toutes ses animations, même celles déjà vues.
  if (quitte === "bienvenue" && S.ecran !== "bienvenue" && S.moi) { attendus = ANIMES; calme = 900; app.querySelector(".scene")?.classList.add("noire"); }
  quitte = S.ecran;
  if (S.ecran === "bienvenue") return; // l'écran du nom reste immobile
  const els = attendus.map(q => app.querySelector(q)).filter(Boolean);
  if (!els.length) return;
  veille = new IntersectionObserver(xs => xs.filter(x => x.isIntersecting).forEach(({ target: el }) => { attendus = attendus.filter(q => !el.matches(q)); veille?.unobserve(el); if (el.matches(".scene")) el.classList.add("vu"); else apresImage().then(() => el.classList.add("vu"), () => {}); }), { threshold: .6 });
  els.forEach(el => el.classList.add("ouverture"));
  const v = veille;
  affichee(calme).then(() => { if (v === veille) els.forEach(el => v.observe(el)); });
};
// Page noire : un toucher ne doit pas activer un bouton qu'on ne voit pas. Il passe l'animation.
document.addEventListener("click", e => {
  const n = app.querySelector(".ouverture~.nuit");
  if (!e.detail || !n || +getComputedStyle(n).opacity < .9) return;
  e.preventDefault(); e.stopPropagation();
  veille?.disconnect(); veille = null; attendus = [];
  app.querySelectorAll(".ouverture").forEach(x => x.classList.remove("ouverture", "vu", "noire"));
}, true);
let eteinte = 0; // extinction de l'écran du nom en cours ; tout nouvel affichage y met fin
const peint = () => {
  clearTimeout(eteinte); eteinte = 0;
  const actif = document.activeElement?.id, cle = [S.ecran, S.carte, S.choix, S.ouverte, S.g?.sortis.length, S.invite.num, S.edite, S.partage?.page].join();
  app.innerHTML = VUES[S.ecran](S); ouverture();
  if (cle !== vu) { scrollTo(0, 0); if (S.ouverte) document.getElementById("carte")?.focus({ preventScroll: true }); }
  else if (actif) { rendu = true; document.getElementById(actif)?.focus({ preventScroll: true }); rendu = false; }
  vu = cle;
  if (S.dlg) {
    dlg.innerHTML = `<div><h2 style="font-size:27px">${esc(S.dlg.titre)}</h2>${S.dlg.texte ? `<p>${esc(S.dlg.texte)}</p>` : ""}${bouton(S.dlg.a, esc(S.dlg.ok), S.dlg.x ?? "", "go")}${S.dlg.autre ? bouton(S.dlg.autre.a, esc(S.dlg.autre.ok), S.dlg.autre.x) : ""}${bouton(S.dlg.non?.a ?? "ferme", S.dlg.non?.ok ?? "Annuler", S.dlg.non?.x ?? "")}</div>`;
    if (!dlg.open) dlg.showModal();
  } else if (dlg.open) dlg.close();
  cale();
};
/* Bouton retour du navigateur : il fait ce que fait le lien « Retour ». L'historique contient autant d'entrées qu'il reste
   de retours possibles (fenêtre ouverte, puis liens « Retour » successifs) ; sans lien « Retour », il garde son effet habituel. */
const cibleRetour = s => { const t = document.createElement("template"); t.innerHTML = VUES[s.ecran](s); return t.content.querySelector(".retour")?.dataset.x; };
const profondeur = (s, max = 6) => { const x = max ? cibleRetour(s) : undefined; return x === undefined ? 0 : 1 + profondeur(MAJ.va(s, x), max - 1); };
const retours = () => (scan.open ? 1 : 0) + (S.dlg ? 1 : 0) + profondeur(S);
const suitRetour = (() => { try { if (window.top !== window) return false; if (history.state?.place === undefined) history.replaceState({ place: 0 }, ""); return true; } catch { return false; } })();
let niveau = suitRetour ? history.state.place : 0, attente = false, delai = 0; // niveau = rang dans l'historique ; attente = déplacement demandé par l'application
const cale = () => {
  if (!suitRetour || attente) return;
  const n = retours();
  while (niveau < n) history.pushState({ place: ++niveau }, "");
  if (niveau > n) { attente = true; clearTimeout(delai); delai = setTimeout(() => { attente = false; }, 1000); history.go(n - niveau); }
};
const annuleDlg = () => envoie(S.dlg?.non?.a ?? "ferme", S.dlg?.non?.x);
const recule = () => { if (scan.open) fermeScan(); else if (S.dlg) annuleDlg(); else { const x = cibleRetour(S); if (x !== undefined) envoie("va", x); } };
if (suitRetour) addEventListener("popstate", e => {
  if (e.state?.place === undefined) return history.replaceState({ place: ++niveau }, ""); // lien ouvert dans la page : nouvelle entrée
  const n = retours(), voulu = attente;
  niveau = e.state.place; attente = true;
  if (!voulu) for (let k = n - niveau; k > 0; k--) recule();
  attente = false; cale();
});
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* stockage indisponible : la partie vit en mémoire */ } };
// Après la saisie du nom, l'écran s'éteint, puis l'accueil est posé dans le noir : son lever du jour part de là, sans couture.
const eteintPuis = suite => {
  eteinte = setTimeout(suite, 700); document.activeElement?.blur();
  app.insertAdjacentHTML("beforeend", '<div class="nuit sort"></div>');
};
const envoie = (a, x) => {
  if (eteinte) return;
  const t = MAJ[a](a === "designe" || a === "demande" ? S : { ...S, dlg: null }, x);
  const baisse = S.ecran === "bienvenue" && t.ecran === "accueil" && ANIMES.length && !matchMedia("(prefers-reduced-motion:reduce)").matches;
  S = EN_JEU.includes(t.ecran) ? { ...t, reprise: t.ecran } : t;
  garde(); baisse ? eteintPuis(peint) : peint();
};
// Partie reçue par l'adresse. Le code est retiré de l'adresse une fois lu, pour qu'un rechargement garde l'écran en cours.
const rejointCode = (s, texte) => {
  const p = R.decodePartage(texte, PAIRES), meme = s.invite.cfg && R.encode(p.cfg) === R.encode(s.invite.cfg);
  return attribue(meme ? { ...s, embarque: 0, ecran: "invite", ouverte: false, msg: "", dlg: null, invite: { ...s.invite, noms: p.noms ?? s.invite.noms, ids: p.ids ?? s.invite.ids } } : { ...ouvreCode(s, texte), dlg: null });
};
const ABIME = "Ces scores sont arrivés incomplets ou abîmés : rien n'a été ajouté. Demande à les recevoir de nouveau.";
const recoit = s => {
  const texte = location.hash, badge = G.decodeBadge(texte), scores = P.decode(texte), abime = P.abime(texte);
  if (!badge && !scores && !abime && !R.decodePartage(texte, PAIRES)) return s;
  try { if (window.top === window) history.replaceState(history.state, "", location.pathname + location.search); } catch { /* adresse laissée telle quelle */ }
  if (scores) { const r = ajouteScores(s, scores); return { ...r.s, ecran: "classement", ouverte: false, msg: r.msg, dlg: null }; }
  if (abime) return { ...s, ecran: "classement", ouverte: false, msg: ABIME, dlg: null };
  // QR code d'un joueur ouvert depuis l'appareil photo : il est ajouté à la prochaine partie.
  return badge ? { ...assiedFlashe(preremplit(s), badge).s, ecran: "reglages", ouverte: false, msg: "", dlg: null } : rejointCode(s, texte);
};
// Sans nom enregistré, on le demande d'abord ; l'écran prévu (accueil, partie reçue par un lien, partie en cours) vient ensuite.
const accueille = s => s.moi || s.ecran === "bienvenue" ? s : { ...s, ecran: "bienvenue", suite: s.ecran === "parametres" ? "accueil" : s.ecran, suiteMsg: s.msg, msg: "" };
const demarre = sauve => {
  try {
    const brut = [1, 2].includes(sauve?.v) ? sauve : JSON.parse(localStorage.getItem(CLE) || "null") ?? Reprise.cherche(localStorage);
    const lu = Reprise.convertit(brut, R.donne);
    if (lu?.v === 2) S = { ...INIT, ...lu, ouverte: false, dlg: null, msg: "", joueurs: (lu.joueurs ?? INIT.joueurs).map(G.complete), absents: (lu.absents ?? []).map(G.complete), journal: lu.journal ?? [] };
    if (S.ecran !== "invite" && !VUES[S.ecran]) S = { ...S, ecran: "accueil" };
  } catch { S = INIT; }
  S = accueille(recoit(S));
  // Un état illisible ne doit pas emporter les joueurs ni les mots saisis.
  try { peint(); } catch { S = { ...INIT, moi: S.moi, joueurs: S.joueurs, absents: S.absents, suiv: S.suiv, journal: S.journal, mots: S.mots }; peint(); }
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* le navigateur décide */ }
};
// Double appui sur une carte : le second ne la referme pas aussitôt, et ne touche rien de l'écran suivant (la carte d'un autre, par exemple).
const REPIT = 500;
let montree = -REPIT, cachee = -REPIT;
document.addEventListener("click", e => {
  const b = e.target.closest("button[data-a],.carte[data-a]"), t = performance.now();
  if (!b || b.disabled || (e.detail && t - cachee < REPIT)) return;
  if (b.id === "carte") {
    if (b.dataset.a === "voir") montree = t;
    else if (t - montree < REPIT) return;
    else cachee = t;
  }
  envoie(b.dataset.a, b.dataset.x);
});
app.addEventListener("change", e => { if (e.target.type === "checkbox") envoie(e.target.dataset.a, e.target.dataset.x); });
app.addEventListener("input", e => { const id = +e.target.dataset.nom; if (id) { S = { ...S, joueurs: S.joueurs.map(j => j.id === id ? { ...j, nom: e.target.value } : j) }; garde(); } });
app.addEventListener("focusin", e => { if (e.target.dataset.nom && !rendu) e.target.select(); });
// Nom validé en quittant le champ. Le délai laisse passer le clic qui a provoqué la sortie ; rien n'est redessiné sans changement.
const verifie = id => {
  if (S.ecran !== "reglages" || S.dlg) return;
  if (app.querySelector(".prise")) return void setTimeout(verifie, 300, id);
  if (document.activeElement?.dataset.nom !== String(id) && MAJ.valide(S, id) !== S) envoie("valide", id);
};
app.addEventListener("change", e => { if (e.target.dataset.nom) setTimeout(verifie, 250, +e.target.dataset.nom); });
app.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.dataset.entree) { e.preventDefault(); envoie(e.target.dataset.entree); }
  else if (e.target.dataset.nom) { e.preventDefault(); const xs = [...app.querySelectorAll("[data-nom]")]; (xs[xs.indexOf(e.target) + 1] || e.target).focus(); }
});
// Glisser-déposer : pendant le geste, seules des translations CSS bougent ; l'état ne change qu'au lâcher.
app.addEventListener("pointerdown", e => {
  const p = e.target.closest("[data-poignee]");
  if (!p || e.button) return;
  e.preventDefault(); p.focus({ preventScroll: true });
  const lis = [...p.closest("ul").children], de = +p.dataset.poignee, li = lis[de];
  const hauts = lis.map(x => x.offsetTop), pas = hauts[1] - hauts[0], depart = e.clientY + scrollY;
  let y = e.clientY, vers = de, tic = 0;
  const place = () => {
    const dy = Math.min(hauts.at(-1) - hauts[de], Math.max(hauts[0] - hauts[de], y + scrollY - depart));
    vers = Math.round((hauts[de] + dy - hauts[0]) / pas);
    lis.forEach((x, i) => { x.style.transform = `translateY(${i === de ? dy : i > de && i <= vers ? -pas : i < de && i >= vers ? pas : 0}px)`; });
  };
  // Défilement automatique près des bords de l'écran, pour les longues listes.
  const boucle = () => {
    const v = y < 80 ? y - 80 : y > innerHeight - 80 ? y - innerHeight + 80 : 0;
    if (v) { scrollBy(0, v / 6); place(); }
    tic = requestAnimationFrame(boucle);
  };
  const bouge = ev => { if (ev.pointerId === e.pointerId) { y = ev.clientY; place(); } };
  const fin = ev => {
    if (ev.pointerId !== e.pointerId) return;
    cancelAnimationFrame(tic);
    removeEventListener("pointermove", bouge); removeEventListener("pointerup", fin); removeEventListener("pointercancel", fin);
    li.classList.remove("prise"); lis.forEach(x => { x.style.transform = ""; });
    if (ev.type === "pointerup" && vers !== de) envoie("deplace", `${de}:${vers}`);
  };
  li.classList.add("prise"); tic = requestAnimationFrame(boucle);
  addEventListener("pointermove", bouge); addEventListener("pointerup", fin); addEventListener("pointercancel", fin);
});
app.addEventListener("keydown", e => {
  const de = e.target.dataset.poignee, d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (de === undefined || !d) return;
  e.preventDefault();
  const vers = +de + d;
  if (vers >= 0 && vers < S.joueurs.length) envoie("deplace", `${de}:${vers}`);
});
dlg.addEventListener("cancel", e => { e.preventDefault(); annuleDlg(); });
addEventListener("hashchange", () => { const t = recoit(S); if (t !== S) { S = accueille(t); garde(); peint(); } else cale(); });
// Données supprimées depuis un autre onglet : celui-ci ne doit pas les réécrire.
addEventListener("storage", e => { if (e.key === CLE && e.newValue === null) { S = accueille(INIT); peint(); } });
// Scanner : fenêtre à part, pour que la vidéo ne soit pas redessinée avec le reste.
const scan = document.getElementById("scan"), etatScan = document.getElementById("scan-etat"), photo = document.getElementById("scan-photo");
const listeScan = document.getElementById("scan-liste"), titreScan = document.getElementById("scan-titre"), finScan = document.getElementById("scan-ferme");
// flashes = null pour lire une partie, sinon les identifiants des joueurs flashés, dans l'ordre.
let eteint = null, essaiScan = 0, flashes = null, recus = null, depart = 0, dernier = "";
const fermeScan = () => {
  const ids = flashes?.length > depart ? flashes : null; flashes = null; recus = null;
  essaiScan++; eteint?.(); eteint = null; if (scan.open) scan.close();
  if (ids?.length) envoie("finFlash", ids.join()); else cale();
};
const montreFlashes = () => {
  listeScan.innerHTML = (flashes ?? []).map((id, i) => `<li>${i + 1}. ${esc(S.joueurs.find(j => j.id === id)?.nom ?? "")}</li>`).join("");
  listeScan.lastElementChild?.scrollIntoView({ block: "nearest" });
};
// La caméra reste ouverte entre deux joueurs ; le même QR code relu en continu est ignoré.
const luJoueur = texte => {
  if (texte === dernier) return false;
  dernier = texte;
  const badge = G.decodeBadge(texte);
  if (!badge) { etatScan.textContent = "Ce QR code n'est pas celui d'un joueur. Chacun trouve le sien dans « " + ENTREES.moi + " »."; return false; }
  const r = assiedFlashe(S, badge);
  if (r.statut === "plein") { etatScan.textContent = `La table est pleine : ${R.MAX} joueurs.`; return false; }
  S = r.s; garde(); peint();
  const nom = S.joueurs.find(j => j.id === r.id).nom, relu = flashes.includes(r.id);
  if (!relu) { flashes = [...flashes, r.id]; try { navigator.vibrate?.(60); } catch { /* sans vibreur */ } }
  etatScan.textContent = relu ? `${nom} est déjà dans la liste.` : `${nom} : c'est noté. Au suivant.`;
  montreFlashes();
  return false;
};
// Scores : un partage peut tenir sur plusieurs QR codes ; la caméra reste ouverte jusqu'au dernier.
const luScores = (texte, paquet) => {
  if (texte === dernier) return false;
  dernier = texte;
  const suite = recus?.total === paquet.total ? recus : { pages: [], bilan: undefined };
  if (suite.pages.includes(paquet.page) && P.importe(S, paquet).ajoutees === 0) return false;
  const r = ajouteScores(S, paquet, suite.bilan);
  recus = { total: paquet.total, pages: [...new Set([...suite.pages, paquet.page])], bilan: { ajoutees: r.ajoutees, deja: r.deja } };
  const fini = recus.pages.length >= paquet.total;
  S = { ...r.s, ecran: "classement", ouverte: false, msg: r.msg }; garde(); peint();
  try { navigator.vibrate?.(60); } catch { /* sans vibreur */ }
  if (fini) { fermeScan(); return true; }
  etatScan.textContent = `${r.msg} QR codes lus : ${recus.pages.length} sur ${paquet.total}. Passe au suivant.`; finScan.textContent = "Terminer";
  return false;
};
const luScan = texte => {
  const paquet = !flashes && P.decode(texte);
  if (paquet) return luScores(texte, paquet);
  if (!flashes && P.abime(texte)) { etatScan.textContent = ABIME; return false; }
  if (recus) { etatScan.textContent = "Ce QR code ne contient pas de scores. L'autre téléphone l'affiche avec « Partager le score »."; return false; }
  if (flashes) return luJoueur(texte);
  if (G.decodeBadge(texte)) { etatScan.textContent = "C'est le QR code d'un joueur. Vise celui de la partie, sur le téléphone principal."; return false; }
  if (!R.decodePartage(texte, PAIRES)) { etatScan.textContent = "Ce QR code n'est pas une partie de Neptune."; return false; }
  fermeScan(); S = rejointCode(S, texte); garde(); peint();
  return true;
};
const ouvreScan = async (joueurs = null, scores = false) => {
  const essai = ++essaiScan;
  flashes = joueurs; recus = scores ? { total: 0, pages: [] } : null; depart = joueurs?.length ?? 0; dernier = "";
  titreScan.textContent = joueurs ? "Flasher les joueurs" : scores ? "Flasher des scores" : "Scanner le QR code"; finScan.textContent = joueurs ? "Terminer" : "Fermer";
  listeScan.innerHTML = "";
  scan.classList.remove("sans"); etatScan.textContent = "Ouverture de la caméra…"; scan.showModal(); setTimeout(cale);
  try {
    const stop = await Scan.camera(document.getElementById("scan-video"), luScan);
    if (essai !== essaiScan) return stop();
    eteint = stop; if (!dernier) etatScan.textContent = flashes ? "Vise le QR code du premier joueur." : "Place le QR code dans le cadre.";
  } catch (e) {
    if (essai !== essaiScan) return;
    scan.classList.add("sans");
    etatScan.textContent = flashes ? "Caméra indisponible ici. Autorise-la dans les réglages du navigateur, ou choisis une photo du QR code de chaque joueur." : e?.name === "NotAllowedError" ? "La caméra n'est pas autorisée ici. Autorise-la dans les réglages du navigateur, choisis une photo du QR code ou saisis le code."
      : "Aucune caméra utilisable. Choisis une photo du QR code ou saisis le code.";
  }
};
document.getElementById("scan-ferme").addEventListener("click", fermeScan);
scan.addEventListener("close", fermeScan);
photo.addEventListener("change", async () => {
  const f = photo.files[0]; photo.value = "";
  if (!f) return;
  try { const t = await Scan.image(f); if (t) { dernier = ""; luScan(t); } else etatScan.textContent = "Aucun QR code trouvé sur cette photo."; } catch { etatScan.textContent = "Cette image n'a pas pu être lue."; }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && eteint) fermeScan(); });
// Un écran qui passe en arrière-plan recache la carte.
document.addEventListener("visibilitychange", () => { if (document.hidden && S.ouverte) { S = { ...S, ouverte: false }; peint(); } });
/* Toujours à la verticale. L'application installée est verrouillée par le manifeste ; un onglet de navigateur ne peut pas l'être,
   donc un téléphone couché y affiche une invitation à le redresser. On lit l'orientation de l'appareil, pas les proportions de la page :
   un clavier ouvert peut la rendre plus large que haute. Ordinateurs et tablettes ne sont pas concernés. */
const couche = document.getElementById("couche");
const estCouche = () => { const e = window.screen, a = e.orientation?.type ?? (Math.abs(window.orientation ?? 0) === 90 ? "landscape" : "portrait"); return a.startsWith("landscape") && Math.min(e.width, e.height) < 600 && matchMedia("(pointer:coarse)").matches; };
const redresse = () => {
  const x = estCouche();
  if (x === couche.classList.contains("vue")) return;
  couche.classList.toggle("vue", x);
  try { x ? couche.showPopover() : couche.hidePopover(); } catch { /* sans popover : position fixe, au-dessus de la page */ }
};
try { screen.orientation.lock("portrait").catch(() => {}); } catch { /* refusé dans un onglet */ }
screen.orientation?.addEventListener?.("change", redresse); addEventListener("orientationchange", redresse); addEventListener("resize", redresse); redresse();
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
document.getElementById("version").innerHTML = `<button type="button" data-a="parametres">Version ${VERSION}</button>`;
hot?.ready ? hot.ready(demarre) : demarre(hot?.data);
}
