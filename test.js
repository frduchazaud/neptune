// node test.js : propriétés vérifiées sur des parties tirées au hasard.
require("./mots.js"); require("./regles.js"); require("./joueurs.js"); require("./elo.js"); require("./reprise.js"); require("./scores.js");
const assert = require("assert"), R = Regles, P = MOTS.flatMap(t => t[1]);
const ri = n => Math.floor(Math.random() * n), pick = xs => xs[ri(xs.length)];
assert(P.length >= 500);
const fins = {};
for (let k = 0; k < 20000; k++) {
  const n = 3 + ri(k % 10 ? 18 : 98), { u, w } = R.surprise(n, Math.random);
  const sp = R.actifs(n, R.SPECIAUX.map(s => s.id).filter(() => Math.random() < .5)), idx = ri(P.length);
  const cfg = { idx, paire: P[idx], graine: ri(65536), n, u, w, sp }, code = R.encode(cfg);
  assert.deepStrictEqual(R.decode(code.toLowerCase(), P), cfg);
  let g = R.partie(cfg);
  assert.deepStrictEqual(R.donne(R.decode(code, P)), g.d);
  assert.equal(g.d.roles.filter(r => r === "sirene").length, u);
  assert.equal(g.d.roles.filter(r => r === "naufrage").length, w);
  if (g.d.speciaux.encordes) assert.equal(new Set(g.d.speciaux.encordes).size, 2);
  for (let s = 0; !g.fin; s++) {
    assert(s < 400, "partie sans fin");
    const avant = JSON.stringify(g), v = R.enVie(g);
    let h;
    if (g.attente.length) h = g.attente[0].t === "kraken" ? R.kraken(g, pick(v)) : R.devine(g, Math.random() < .1 ? g.d.marin : "zzz");
    else {
      const o = R.parole(g, true).ordre, p = R.premier(g, true);
      assert.deepStrictEqual([...o].sort(), [...v].sort());
      // Un seul tirage : le premier a un mot, ne change pas, et cède la place au vivant suivant dans l'anneau.
      assert.notEqual(g.d.roles[p], "naufrage");
      assert.equal(p, R.premier(R.partie(cfg), true));
      const anneau = Array.from({ length: n }, (_, k) => (p + k) % n);
      assert.deepStrictEqual(o, anneau.filter(i => g.vivants[i]));
      assert.deepStrictEqual(R.parole(R.tourSuivant(g), true).ordre, o);
      h = R.vote(g, pick(v.filter(i => i !== g.renvoi)));
    }
    assert.equal(JSON.stringify(g), avant, "état muté");
    assert.notEqual(JSON.stringify(h), avant, "coup sans effet");
    g = h;
  }
  const roles = g.fin.gagnants.map(i => g.d.roles[i]);
  if (g.fin.camp === "marins") assert(roles.length === n - u - w && roles.every(r => r === "marin"));
  if (g.fin.camp === "intrus") assert(roles.length && roles.every(r => r !== "marin"));
  fins[g.fin.camp] = (fins[g.fin.camp] || 0) + 1;
}
// Cas fixes
const d = (marin, sirene) => ({ marin, sirene });
assert(R.trouve(d("Œufs brouillés", "Omelette"), "les oeufs brouilles"));
assert(R.trouve(d("Poire", "Pomme"), "une poire") && !R.trouve(d("Poire", "Pomme"), "pomme"));
assert(!R.trouve(d("Poisson", "Poison"), "poison") && R.trouve(d("Croissant", "Brioche"), "croisant"));
for (const [a, b] of P) assert(R.trouve(d(a, b), a) && !R.trouve(d(a, b), b), a + "/" + b);
const g0 = R.partie({ paire: ["a", "b"], graine: 5, n: 3, u: 1, w: 0, sp: [] }), t = g0.d.roles.indexOf("sirene");
assert.deepStrictEqual(R.points(R.vote(g0, t)), g0.d.roles.map(r => r === "marin" ? 2 : 0));
assert.deepStrictEqual(R.points(R.vote(g0, (t + 1) % 3)), g0.d.roles.map(r => r === "sirene" ? 10 : 0));
assert.deepStrictEqual([[0, 2], [3, 0], [1, 1], [2, 99], [9, 0]].map(([a, b]) => R.deplace([..."abcd"], a, b).join("")), ["bcad", "dabc", "abcd", "abdc", "abcd"]);
const tirages = Array(5).fill(0);
for (let graine = 0; graine < 20000; graine++) tirages[R.premier(R.partie({ paire: ["a", "b"], graine, n: 5, u: 1, w: 1, sp: [] }), true)]++;
assert(tirages.every(x => Math.abs(x - 4000) < 300), "tirage déséquilibré : " + tirages);
for (let k = 0; k < 3000; k++) {
  const n = 3 + ri(98), cfg = { idx: ri(P.length), graine: ri(65536), n, u: 1, w: 0, sp: [] }, code = R.encode(cfg);
  const noms = Array.from({ length: n }, () => pick(["Zoé", "Jean-Noël", "李雷", "🦑 Kraken", "O'Brien & <b>", "a".repeat(24)])), t = R.encodePartage(code, noms);
  assert(/^[\w.-]+$/.test(t)); const p = R.decodePartage("https://x.fr/neptune/#" + t, P);
  assert.deepStrictEqual(p.noms, noms); assert.equal(p.code, code);
  assert.equal(R.decodePartage(code, P).noms, null); assert.equal(R.decodePartage(code + ".@@", P).noms, null); assert.equal(R.decodePartage(R.encodePartage(code, noms.slice(1)), P).noms, null);
  { const ids = noms.map((_, i) => i % 2 ? `a-_${"BCDEFGHIJKLMNOPQRSTUVWXYZ"[i]}12345678` : undefined), q = R.decodePartage(R.encodePartage(code, noms, ids), P), z = R.decodePartage(R.encodePartage(code, null, ids), P);
    assert.deepEqual([q.noms, q.ids], [noms, ids.map(x => x?.slice(0, 4) ?? "")]); assert.deepEqual([z.noms, z.ids], [null, q.ids]); assert.equal(R.decodePartage(R.encodePartage(code, noms, ids.slice(1)), P).ids, null); assert.equal(R.decodePartage(t, P).ids, null); }
}
let faux = 0; const c0 = R.encode({ idx: 3, graine: 9, n: 5, u: 1, w: 1, sp: [] });
for (let i = 0; i < 14; i++) for (const c of "0123456789ABCDEFGHJKMNPQRSTVWXYZ") if (c0[i] !== "-" && c0[i] !== c && R.decode(c0.slice(0, i) + c + c0.slice(i + 1), P)) faux++;
console.log("OK", P.length, "paires ; issues :", fins, "; fautes de frappe non détectées :", faux, "/ 372");

// Registre des joueurs : suites d'actions au hasard. Aucun joueur classé ne se perd, aucun point ne disparaît.
const G = Registre, noms = ["Zoé", "zoe ", "Léa", "Max", "", "Joueur 2", "Noé"];
for (let k = 0; k < 3000; k++) {
  let s = { joueurs: [1, 2, 3].map(i => G.neuf(i, "Joueur " + i)), absents: [], suiv: 4 }, total = 0, parties = 0;
  for (let q = 0; q < 25; q++) {
    const avant = JSON.stringify(s), a = ri(7), id = pick(G.tous(s)).id;
    let t = s;
    if (a === 0) t = G.taille(s, 3 + ri(5));
    else if (a === 1 && s.joueurs.length > 3) t = G.retire(s, id);
    else if (a === 2) t = G.rappelle(s, id);
    else if (a === 3) {
      const j = pick(s.joueurs), r = G.valide({ ...s, joueurs: s.joueurs.map(x => x === j ? { ...x, nom: pick(noms) } : x) }, j.id);
      t = r.conflit ? pick([G.renomme, G.restaure, G.remplace])(r.s, r.conflit) : r.s;
    } else if (!G.doublon(s)) {
      const ids = s.joueurs.map(j => j.id), pts = ids.map(() => pick([0, 2, 6, 10, -2])), gg = ids.map((_, i) => i).filter(i => pts[i] > 0);
      t = G.compte(s, ids, pts, gg, 1);
      if (a === 6) t = G.compte(t, ids, pts, gg, -1); else { total += pts.reduce((x, y) => x + y, 0); parties += ids.length; }
    }
    assert.equal(JSON.stringify(s), avant, "registre muté");
    s = t;
    const xs = G.tous(s);
    assert.equal(xs.reduce((x, j) => x + j.pts, 0), total); assert.equal(xs.reduce((x, j) => x + j.parties, 0), parties);
    assert.equal(new Set(xs.map(j => j.id)).size, xs.length); assert(s.joueurs.length >= 3);
  }
}
// QR codes personnels.
{
  const vide = () => ({ joueurs: [1, 2, 3, 4, 5].map(i => G.neuf(i, `Joueur ${i}`)), absents: [], suiv: 6 }), U = k => String(k).padStart(12, "x");
  for (const nom of ["Zoé", "李雷", "🦑 Kraken", "O'Brien & <b>", "a".repeat(24)]) assert.deepStrictEqual(G.decodeBadge("https://x.fr/neptune/#" + G.encodeBadge({ uid: U(1), nom })), { uid: U(1), nom });
  for (const t of ["", "J.x.y", "J." + U(1) + ".@@", "J." + U(1) + "._w", G.encodeBadge({ uid: U(1), nom: "a".repeat(25) }), G.encodeBadge({ uid: U(1), nom: "  " })]) assert.equal(G.decodeBadge(t), null, t);
  { const moi = { uid: "abcdefghijkl", nom: "Ada" }, v = (noms, ids) => G.place(moi, noms, ids);
    assert.equal(v(["Zoé", " ADA", "Max"]), 1); assert.equal(v(["Zoé", "Max"]), -1); assert.equal(v(null, null), -1); assert.equal(G.place(null, ["Ada"], null), -1);
    assert.equal(v(["Ada", "Ada 2"], ["zzzz", "abcd"]), 1); assert.equal(v(["Ada", "Ada 2"]), -1); assert.equal(v(["Ada 2", "Max"]), -1); assert.equal(v(["Ada", "Max"], ["zzzz", ""]), -1); assert.equal(v(["Ada", "ada"]), -1);
    assert.equal(v(["Ada", "Max"], ["", "zzzz"]), 0); assert.equal(v(null, ["", "", "abcd"]), 2); assert.equal(v(["Ada", "Max"], ["abcd", "abcd"]), -1); assert.equal(v(["Adam", "Ada-Lou", "Ada"]), 2); }
  assert.equal(R.decodePartage(G.encodeBadge({ uid: U(1), nom: "Zoé" }), P), null);
  const f = (s, k, nom) => G.flashe(s, { uid: U(k), nom }, 100).s, table = s => s.joueurs.map(j => j.nom).join();
  let s = f(f(f(vide(), 1, "Zoé"), 2, "Max"), 3, "zoe");
  assert.equal(table(s), "Zoé,Max,zoe 2,Joueur 4,Joueur 5"); s = G.sansVides(s, 3); assert.equal(table(s), "Zoé,Max,zoe 2");
  s = G.compte(s, s.joueurs.map(j => j.id), [2, 2, 0], [0, 1], 1);
  s = f(G.retire(s, s.joueurs[0].id), 1, "Zoélie"); assert.equal(table(s), "Max,zoe 2,Zoélie"); assert.equal(s.joueurs[2].pts, 2); assert.equal(s.absents.length, 0);
  assert.equal(table(f(s, 3, "zoe")), "Max,zoe,Zoélie"); assert.equal(G.flashe(s, { uid: U(2), nom: "Max" }, 100).statut, "deja");
  // Un « Joueur n » cède sa place même après avoir joué, et garde ses scores parmi les absents ; sans place à prendre, la table s'agrandit.
  { let t = G.compte(vide(), [1, 2, 3, 4, 5], [2, 0, 0, 0, 0], [0], 1); t = f(t, 1, "Zoé"); assert.equal(table(t), "Zoé,Joueur 2,Joueur 3,Joueur 4,Joueur 5"); assert.equal(t.absents[0].pts, 2); assert.equal(t.absents[0].nom, "Joueur 1");
    t = ["Max", "Léa", "Noé", "Ada"].reduce((r, n, i) => f(r, 10 + i, n), t); assert.equal(table(t), "Zoé,Max,Léa,Noé,Ada"); assert.equal(table(f(t, 20, "Tom")), "Zoé,Max,Léa,Noé,Ada,Tom"); assert.equal(t.absents.length, 5);
    assert.equal(G.flashe(G.compte(vide(), [1, 2, 3, 4, 5], [2, 0, 0, 0, 0], [0], 1), { uid: U(1), nom: "Zoé" }, 5).statut, "ajoute"); }
  // Changement de nom du propriétaire : même joueur, mêmes scores, à la table comme parmi les absents.
  const nomDe = (s, k) => G.tous(s).find(j => j.uid === U(k));
  assert.equal(nomDe(G.identifie(s, "Zoélie", { uid: U(1), nom: "Capitaine" }), 1).pts, 2); assert.equal(nomDe(G.identifie(s, "Zoélie", { uid: U(1), nom: "Capitaine" }), 1).ref, "Capitaine");
  assert.equal(nomDe(G.identifie(s, "Zoélie", { uid: U(1), nom: "max" }), 1).nom, "max 2"); assert.equal(nomDe(G.identifie(G.retire(s, nomDe(s, 1).id), "Zoélie", { uid: U(1), nom: "Io" }), 1).nom, "Io");
  assert.equal(G.identifie(vide(), null, { uid: U(1), nom: "Joueur 2" }).joueurs[1].uid, undefined);
  { let t = G.compte({ ...vide(), joueurs: [G.neuf(1, "Léa")] }, [1], [5], [0], 1); t = G.identifie(t, null, { uid: U(7), nom: "lea" }); assert.equal(nomDe(t, 7).pts, 5); t = G.identifie(t, "lea", { uid: U(7), nom: "Ada" }); assert.equal(t.joueurs[0].nom, "Ada"); assert.equal(t.joueurs.length, 1); }
  // Table composée depuis les joueurs connus, à la table ou absents ; personne ne se perd.
  { let t = G.retire(s, s.joueurs[0].id); const ids = [t.absents[0].id, t.joueurs[1].id], u = G.attable(t, ids); assert.deepStrictEqual(u.joueurs.map(j => j.id), ids); assert.equal(G.tous(u).length, G.tous(t).length); assert.equal(new Set(G.tous(u).map(j => j.id)).size, G.tous(u).length); }
  assert.equal(G.soi([G.neuf(1, "zoé")], { uid: U(1), nom: "Zoe" }).id, 1); assert.equal(G.soi([{ ...G.neuf(1, "Zoé"), uid: U(2) }], { uid: U(1), nom: "Zoé" }), undefined);
  // Un joueur saisi à la main retrouve ses points au premier flash.
  let m = { ...vide(), joueurs: [G.neuf(1, "Léa"), G.neuf(2, "Noé"), G.neuf(3, "Tom")] }; m = G.compte(m, [1, 2, 3], [5, 0, 0], [0], 1); m = f(m, 9, "lea"); assert.equal(m.joueurs.length, 3); assert.equal(m.joueurs[0].pts, 5);
  assert.equal(G.flashe(m, { uid: U(8), nom: "Ada" }, 3).statut, "plein");
  assert.equal(table(G.attable(m, [3, 1])), "Tom,lea"); assert.equal(G.attable(m, [3, 1]).absents[0].nom, "Noé");
}
console.log("OK registre des joueurs");

// Elo : somme nulle, bornes, symétrie des rôles, et rang conforme au niveau.
const somme = xs => xs.reduce((a, b) => a + b, 0), pres = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, a + " != " + b);
pres(Elo.attendu(1500, 1500), .5); pres(Elo.attendu(1900, 1500), 10 / 11);
assert.deepStrictEqual(Elo.variations([1500, 1500, 1500, 1500, 1500], [0, 1, 2]), [8, 8, 8, -12, -12]);
assert.deepStrictEqual(Elo.variations([1500, 1500, 1500, 1500, 1500], [4]), [-4, -4, -4, -4, 16]);
pres(Elo.variations([1600, 1500], [0])[0], 32 * (1 - Elo.attendu(1600, 1500)));
for (let k = 0; k < 3000; k++) {
  const n = 3 + ri(20), cotes = Array.from({ length: n }, () => 900 + ri(1200)), gg = R.melange(Math.random, cotes.map((_, i) => i)).slice(0, 1 + ri(n - 1)), v = Elo.variations(cotes, gg);
  pres(somme(v), 0); assert(v.every((x, i) => Math.abs(x) <= Elo.K && (x > 0) === gg.includes(i)));
}
const saison = (N, gagne) => Array.from({ length: N }, (_, k) => { const ids = R.melange(Math.random, [1, 2, 3, 4, 5]); const roles = ["marin", "marin", "marin", "sirene", "naufrage"], c = gagne(ids); return { cle: k, ids, roles, gagnants: c ? [0, 1, 2] : [3, 4], pts: c ? [2, 2, 2, 0, 0] : [0, 0, 0, 10, 6] }; });
const j1 = saison(2000, () => Math.random() < .75), f1 = Elo.fiches(j1);
pres(somme(Object.values(f1).map(f => f.elo)), 5 * Elo.DEPART, 1e-3);
assert(Object.values(f1).every(f => f.parties === 2000 && somme(Object.values(f.roles).map(r => r[0])) === 2000 && Math.abs(f.elo - Elo.DEPART) < 200), "le hasard des rôles ne doit pas creuser d'écart");
const f2 = Elo.fiches(saison(1000, ids => Math.random() < (ids.indexOf(1) < 3 ? .8 : .2)));
assert([2, 3, 4, 5].every(i => f2[1].elo > f2[i].elo), "le meilleur joueur doit finir en tête");
assert.deepStrictEqual(Elo.fiches(j1.slice(0, -1)), Elo.fiches(j1.filter(p => p.cle !== 1999)));
const cl = Elo.classement([1, 2, 3, 9].map(i => ({ ...G.neuf(i, "J" + i), pts: 4 })), j1.slice(0, 1)); assert(cl.at(-1).id === 9 && cl.at(-1).rang === null && cl[0].rang === 1);
console.log("OK Elo");

// Reprise d'une sauvegarde de la version 1 : rôles reconnus par leurs premières lettres, scores intacts, une seule conversion.
{
  const g = R.partie({ paire: ["a", "b"], graine: 9, n: 5, u: 1, w: 1, sp: ["amiral"] });
  const v1 = { v: 1, ecran: "tour", suiv: 6, joueurs: [{ id: 1, nom: "Zoé", pts: 12 }], sp: ["ju", "bo"], passe: [], g: { ...g, cfg: { ...g.cfg, sp: ["ju"] }, d: null }, journal: [{ cle: 1, ids: [1, 2, 3], roles: ["c", "u", "w"], gagnants: [0], pts: [2, 0, 0] }] };
  const v2 = Reprise.convertit(v1, R.donne);
  assert.deepStrictEqual(v2.g, g); assert.deepStrictEqual(v2.sp, ["amiral", "ressac"]); assert.deepStrictEqual(v2.journal[0].roles, ["marin", "sirene", "naufrage"]);
  assert.deepStrictEqual(v2.joueurs, v1.joueurs); assert.equal(Reprise.convertit(v2, R.donne), v2);
  const stock = o => Object.assign(Object.create({ getItem(k) { return this[k]; } }), o);
  assert.deepStrictEqual(Reprise.cherche(stock({ "x-v1": "{", "y-v1": '{"v":1}', "z-v1": JSON.stringify(v1) })), JSON.parse(JSON.stringify(v1))); assert.equal(Reprise.cherche(stock({})), null);
  console.log("OK reprise de la version 1");
}

// Partage des scores : aller-retour, textes abîmés, doublons, ordre indifférent, points conservés.
{
  const S = Scores, noms = ["Zoé", "李雷", "🦑 Kraken", "O'Brien & <b>", "Max", "Joueur 6", "Ada"], U = k => String(k).padStart(12, "x");
  const depart = (k = 0) => ({ joueurs: noms.map((n, i) => ({ ...G.neuf(i + 1, n), ...(i % 2 ? { uid: U(i) } : {}) })), absents: [], suiv: 8, journal: [], k });
  const joue = (s, t) => { const n = 3 + ri(5), ids = R.melange(Math.random, s.joueurs.map(j => j.id)).slice(0, n), roles = ids.map((_, i) => ["marin", "marin", "sirene", "naufrage"][i % 4]), gagnants = Math.random() < .5 ? [0, 1] : [2], pts = ids.map((_, i) => (gagnants.includes(i) ? 10 : 0) + pick([-2, 0, 2, 4])); return { ...G.compte(s, ids, pts, gagnants, 1), journal: [...s.journal, { cle: `${t}-${ri(65536)}`, ids, roles, gagnants, pts }] }; };
  const bilan = s => Object.fromEntries(Elo.classement(G.tous(s).filter(G.classe), s.journal).map(j => [j.ref, [j.pts, j.parties, j.victoires, j.fiche?.elo.toFixed(9)]])), vierge = () => ({ joueurs: [1, 2, 3, 4, 5].map(i => G.neuf(i, `Joueur ${i}`)), absents: [], suiv: 6, journal: [] });
  for (let k = 0; k < 60; k++) {
    let s = depart(); for (let i = 0; i < 12; i++) s = joue(s, 1798500000000 + i * 60000);
    const p = S.paquet(s.journal, G.tous(s)), t = S.encode(p); assert(/^S\.[\w-]+$/.test(t)); assert.deepStrictEqual(S.decode("https://x.fr/neptune/#" + t), p);
    assert.equal(G.decodeBadge(t), null); assert.equal(R.decodePartage(t, P), null); 
    // Toute coupure et tout caractère changé sont refusés, y compris juste avant la dernière partie.
    for (let c = 1; c < 40; c++) assert(S.abime(t.slice(0, -c)));
    { const c = 2 + ri(t.length - 3), x = pick([..."ABCxyz019_-"].filter(x => x !== t[c])); assert(S.abime(t.slice(0, c) + x + t.slice(c + 1))); } assert(!S.abime(t) && !S.abime("#J.x.y") && !S.abime(""));
    const r = S.importe(vierge(), p); assert.equal(r.ajoutees, 12); assert.deepStrictEqual(bilan(r.s), bilan(s)); assert.equal(S.importe(r.s, p).s, r.s); assert.equal(S.importe(s, p).ajoutees, 0);
    // par lots, dans le désordre, avec recouvrement
    const ls = S.lots(s.journal, l => l.length <= 5); assert.deepStrictEqual(ls.flatMap(l => [...l].reverse()), [...s.journal].reverse());
    const m = R.melange(Math.random, [...ls, s.journal.slice(3, 9)]).reduce((r, l) => S.importe(r, S.paquet(l, G.tous(s))).s, vierge()); assert.deepStrictEqual(bilan(m), bilan(s));
    // renvoyer les parties reçues ne crée pas de nouvel identifiant
    assert.equal(S.importe(s, S.paquet(m.journal, G.tous(m))).ajoutees, 0);
  }
  // Lien créé par une version précédente (format 1).
  { const p = S.decode("S.AQEBAwRab8OpA01heARMw6lhRi4rPpLXazLu3AMAJgFCAoQ5-Wqtx4xrMu8YAwAmAUIChA"); assert.equal(p.parties.length, 2); assert.deepStrictEqual(p.joueurs.map(j => j.nom), ["Zoé", "Max", "Léa"]); assert.deepStrictEqual(p.parties[1].pts, [2, -2, 0]); }
  for (const t of ["", "S.", "S.A", "S.AQEB", "S.@@", "J.x.y"]) assert.equal(S.decode(t), null);
  for (let k = 0; k < 20000; k++) S.decode("S." + Array.from({ length: ri(60) }, () => "ABCDEFabc019_-"[ri(14)]).join(""));
  assert.equal(new Set(Array.from({ length: 50000 }, (_, i) => S.hache(`${1798500000000 + i}-7`))).size, 50000);
  console.log("OK partage des scores");
}
