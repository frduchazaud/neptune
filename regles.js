// Noyau pur du jeu : aucune entrée-sortie, aucun état global, aucune valeur mutée après retour.
// Toute la donne découle de la configuration : donne(cfg) est déterministe, ce qui permet
// à plusieurs téléphones de calculer la même partie à partir d'un simple code.
globalThis.Regles = (() => {
  const MIN = 3, MAX = 100;
  // Rôles spéciaux. L'ordre fixe les bits du code de partie. nb = joueurs concernés, min = effectif requis.
  const SPECIAUX = [
    { id: "amiral", nom: "Amiral", nb: 1, min: 3, txt: "Connu de tous. Il tranche les égalités, même éliminé." },
    { id: "encordes", nom: "Encordés", nb: 2, min: 5, txt: "Deux joueurs liés : si l'un est éliminé, l'autre l'est aussi." },
    { id: "kraken", nom: "Kraken", nb: 1, min: 5, txt: "Éliminé, il entraîne un autre joueur avec lui." },
    { id: "corsaires", nom: "Corsaires", nb: 2, min: 5, txt: "Deux rivaux : le premier éliminé perd 2 points, l'autre en gagne 2." },
    { id: "hollandais", nom: "Hollandais volant", nb: 1, min: 4, txt: "Éliminé, il continue à débattre et à voter." },
    { id: "ressac", nom: "Ressac", nb: 1, min: 4, txt: "Une seule fois, les votes contre lui se retournent contre leurs auteurs." },
    { id: "brulot", nom: "Brûlot", nb: 1, min: 4, txt: "Premier éliminé par un vote, il gagne 4 points." },
    { id: "scaphandrier", nom: "Scaphandrier", nb: 0, min: 3, txt: "À chaque tour, un joueur tiré au sort mime son mot sans parler." }
  ];

  const borne = (a, b, x) => Math.min(b, Math.max(a, x));
  const alea = graine => { // mulberry32
    let a = Math.imul(graine + 1, 0x9E3779B1) | 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const melange = (r, xs) => xs.reduceRight((ys, _, i) => {
    const j = Math.floor(r() * (i + 1));
    [ys[i], ys[j]] = [ys[j], ys[i]];
    return ys;
  }, [...xs]);
  const deplace = (xs, de, vers) => {
    const reste = xs.filter((_, i) => i !== de), v = borne(0, reste.length, vers);
    return xs[de] === undefined ? xs : [...reste.slice(0, v), xs[de], ...reste.slice(v)];
  };
  const indices = n => Array.from({ length: n }, (_, i) => i);

  const maxIntrus = n => Math.floor((n - 1) / 2);
  const suggestion = n => {
    const inf = borne(1, maxIntrus(n), Math.round(n * 0.3));
    const w = n >= 5 ? Math.max(1, Math.round(inf / 3)) : 0;
    return { u: inf - w, w };
  };
  const ajuste = (n, { u, w }) => {
    const m = maxIntrus(n), w2 = borne(0, m, w), u2 = borne(w2 ? 0 : 1, m - w2, u);
    return { u: u2, w: w2 };
  };
  const surprise = (n, r) => {
    const inf = 1 + Math.floor(r() * maxIntrus(n)), w = Math.floor(r() * (inf + 1));
    return { u: inf - w, w };
  };
  const actifs = (n, sp) => SPECIAUX.filter(s => sp.includes(s.id) && n >= s.min).map(s => s.id);

  // cfg = { paire:[a,b], graine, n, u, w, sp:[id] } ; u = nombre de Sirènes, w = nombre de Naufragés
  const donne = ({ paire, graine, n, u, w, sp }) => {
    const r = alea(graine), [marin, sirene] = r() < 0.5 ? paire : [paire[1], paire[0]];
    const ordre = melange(r, indices(n)), roles = Array(n).fill("marin");
    ordre.forEach((j, k) => { if (k < u) roles[j] = "sirene"; else if (k < u + w) roles[j] = "naufrage"; });
    const file = melange(r, indices(n)), pris = actifs(n, sp);
    const speciaux = SPECIAUX.reduce(([acc, k], s) => pris.includes(s.id) && s.nb
      ? [{ ...acc, [s.id]: indices(s.nb).map(i => file[(k + i) % n]) }, k + s.nb]
      : [acc, k], [{}, 0])[0];
    return { marin, sirene, roles, speciaux, scaphandrier: pris.includes("scaphandrier") };
  };
  const motDe = (d, i) => ({ marin: d.marin, sirene: d.sirene, naufrage: null })[d.roles[i]];
  const a = (d, id, i) => (d.speciaux[id] || []).includes(i);
  const autre = (d, id, i) => a(d, id, i) ? d.speciaux[id].find(x => x !== i) : undefined;

  const partie = cfg => ({
    cfg, d: donne(cfg), vivants: Array(cfg.n).fill(true), sortis: [], attente: [], tour: 1,
    ressacUse: false, renvoi: null, corsaires: null, brulot: null, fin: null
  });
  const enVie = g => indices(g.cfg.n).filter(i => g.vivants[i]);
  // Les joueurs forment un anneau. Le premier est tiré au sort une seule fois par partie, parmi ceux
  // qui ont un mot si protegeNaufrage. Il ouvre chaque tour ; éliminé, il cède la place au vivant suivant.
  // Ce suivant peut être sans mot : le sauter publiquement révélerait son rôle.
  const premier = (g, protegeNaufrage) => {
    const tous = indices(g.cfg.n), possibles = protegeNaufrage ? tous.filter(i => g.d.roles[i] !== "naufrage") : tous;
    return possibles[Math.floor(alea(g.cfg.graine * 131 + 7)() * possibles.length)];
  };
  const parole = (g, protegeNaufrage) => {
    const v = enVie(g), p = premier(g, protegeNaufrage);
    const ordre = [...v.filter(i => i >= p), ...v.filter(i => i < p)];
    return { ordre, scaphandrier: g.d.scaphandrier ? v[Math.floor(alea(g.cfg.graine * 131 + g.tour * 7 + 3)() * v.length)] : null };
  };

  const sort = (g, i) => {
    if (!g.vivants[i]) return g;
    const g1 = {
      ...g, vivants: g.vivants.map((x, k) => k === i ? false : x), sortis: [...g.sortis, i],
      attente: [...g.attente, ...(g.d.roles[i] === "naufrage" ? [{ t: "devine", i }] : []), ...(a(g.d, "kraken", i) ? [{ t: "kraken", i }] : [])]
    };
    const rival = autre(g.d, "corsaires", i), g2 = rival !== undefined && !g.corsaires ? { ...g1, corsaires: { perd: i, gagne: rival } } : g1;
    const coeur = autre(g.d, "encordes", i);
    return coeur === undefined ? g2 : sort(g2, coeur);
  };
  const conclut = g => {
    if (g.fin) return g;
    const attente = enVie(g).length ? g.attente : g.attente.filter(x => x.t !== "kraken");
    if (attente.length) return { ...g, attente };
    const v = enVie(g), inf = v.filter(i => g.d.roles[i] !== "marin");
    const fin = !inf.length ? { camp: "marins", gagnants: indices(g.cfg.n).filter(i => g.d.roles[i] === "marin") }
      : v.length - inf.length <= 1 ? { camp: "intrus", gagnants: inf } : null;
    return { ...g, attente, fin };
  };
  const vote = (g, i) => {
    if (g.fin || g.attente.length || !g.vivants[i]) return g;
    if (g.renvoi === null && a(g.d, "ressac", i) && !g.ressacUse) return { ...g, ressacUse: true, renvoi: i };
    const brulot = !g.sortis.length && a(g.d, "brulot", i) ? i : g.brulot;
    return conclut(sort({ ...g, brulot, renvoi: null }, i));
  };
  const kraken = (g, cible) => g.attente[0]?.t !== "kraken" || !g.vivants[cible] ? g : conclut(sort({ ...g, attente: g.attente.slice(1) }, cible));
  const tourSuivant = g => ({ ...g, tour: g.tour + 1 });

  const norme = s => s.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/^(le|la|les|l|un|une|des|du|de la) /, "").split(" ").map(m => m.length > 3 ? m.replace(/[sx]$/, "") : m).join("");
  const distance = (s, t) => [...s].reduce((l, c, i) => [...t].reduce((m, e, j) =>
    [...m, Math.min(l[j + 1] + 1, m[j] + 1, l[j] + (c === e ? 0 : 1))], [i + 1]), indices(t.length + 1))[t.length];
  const trouve = (d, essai) => {
    const [e, c, f] = [essai, d.marin, d.sirene].map(norme);
    return !!e && (e === c || (e !== f && c.length >= 6 && distance(e, c) <= 1));
  };
  const devine = (g, essai) => {
    const x = g.attente[0];
    if (x?.t !== "devine") return g;
    return trouve(g.d, essai) ? { ...g, attente: [], fin: { camp: "naufrage", gagnants: [x.i], essai } }
      : conclut({ ...g, attente: g.attente.slice(1) });
  };

  const GAIN = { marin: 2, naufrage: 6, sirene: 10 };
  const points = g => indices(g.cfg.n).map(i =>
    (g.fin?.gagnants.includes(i) ? GAIN[g.d.roles[i]] : 0)
    + (g.corsaires ? (g.corsaires.gagne === i ? 2 : g.corsaires.perd === i ? -2 : 0) : 0)
    + (g.brulot === i ? 4 : 0));

  // Code de partie : paire 10 bits, graine 16, n 7, u 6, w 6, spéciaux 8, contrôle 7 = 60 bits = 12 caractères.
  const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", TAILLES = [10, 16, 7, 6, 6, 8];
  const controle = v => Number((v * 2654435761n ^ (v >> 23n)) % 127n);
  const encode = ({ idx, graine, n, u, w, sp }) => {
    const bits = SPECIAUX.reduce((b, s, k) => sp.includes(s.id) ? b | 1 << k : b, 0);
    const v = [idx, graine, n, u, w, bits].reduce((v, x, k) => v << BigInt(TAILLES[k]) | BigInt(x), 0n);
    const t = v << 7n | BigInt(controle(v));
    return indices(12).map(k => ALPHA[Number(t >> BigInt(55 - 5 * k) & 31n)]).join("").replace(/(.{4})(?=.)/g, "$1-");
  };
  const decode = (texte, paires) => {
    const s = texte.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
    if (s.length !== 12 || [...s].some(c => !ALPHA.includes(c))) return null;
    const t = [...s].reduce((v, c) => v << 5n | BigInt(ALPHA.indexOf(c)), 0n), v = t >> 7n;
    if (Number(t & 127n) !== controle(v)) return null;
    const [x] = TAILLES.reduceRight(([acc, r], b) => [[Number(r & (1n << BigInt(b)) - 1n), ...acc], r >> BigInt(b)], [[], v]);
    const [idx, graine, n, u, w, bits] = x;
    if (!paires[idx] || n < MIN || n > MAX || u + w < 1 || u + w > maxIntrus(n)) return null;
    return { idx, paire: paires[idx], graine, n, u, w, sp: SPECIAUX.filter((_, k) => bits >> k & 1).map(s => s.id) };
  };

  // Partage : « CODE » ou « CODE.noms », noms en base64url (UTF-8, un nom par ligne). Des noms illisibles
  // ou en nombre différent de l'effectif sont ignorés : le code seul suffit pour jouer.
  // Suivent, si des joueurs ont été flashés, les 4 premiers caractères de l'identifiant de chacun, vides pour les autres : « CODE.noms.aB3d..x_9Z ».
  // Une version plus ancienne du jeu ignore cette fin.
  const encodePartage = (code, noms, uids = []) => {
    const n = noms ? btoa(String.fromCharCode(...new TextEncoder().encode(noms.join("\n")))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "";
    return [code, ...(uids.some(Boolean) ? [n, ...uids.map(u => u ? u.slice(0, 4) : "")] : n ? [n] : [])].join(".");
  };
  const decodeNoms = (texte, n) => {
    try {
      const o = Uint8Array.from(atob(texte.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      const noms = new TextDecoder("utf-8", { fatal: true }).decode(o).split("\n").map(x => x.trim());
      return noms.length === n && noms.every(x => x && x.length <= 24) ? noms : null;
    } catch { return null; }
  };
  // Lit une adresse complète, un partage ou un code seul.
  const decodePartage = (texte, paires) => {
    const [code, noms, ...ids] = texte.split("#").at(-1).trim().split("."), cfg = decode(code, paires);
    return cfg && { code, cfg, noms: noms ? decodeNoms(noms, cfg.n) : null, ids: ids.length === cfg.n && ids.every(x => /^([\w-]{4})?$/.test(x)) ? ids : null };
  };

  return { MIN, MAX, SPECIAUX, GAIN, alea, melange, deplace, maxIntrus, suggestion, ajuste, surprise, actifs, donne, motDe, autre, a, partie, enVie, premier, parole, vote, kraken, devine, trouve, tourSuivant, points, encode, decode, encodePartage, decodePartage };
})();
