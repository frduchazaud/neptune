// Partage des parties terminées : fonctions pures. Une partie du journal devient quelques octets, puis un texte « S.… ».
// Chaque partie porte un identifiant de 48 bits, haché depuis sa date et son heure (à la milliseconde) et son tirage :
// deux parties restent distinctes, et une partie reçue deux fois n'est comptée qu'une.
globalThis.Scores = (() => {
  const G = Registre, VERSION_FORMAT = 2, ROLES = ["marin", "sirene", "naufrage"], PTS_MIN = -4;
  const b64 = os => btoa(os.reduce((t, o) => t + String.fromCharCode(o), "")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const octets = t => [...atob(t.replace(/-/g, "+").replace(/_/g, "/"))].map(c => c.charCodeAt(0));
  const nombre = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** (n - 1 - i)) % 256);
  const somme = os => os.reduce((v, o) => v * 256 + o, 0);

  const hache = texte => { // cyrb53, réduit à 48 bits
    const [a, b] = [...texte].reduce(([a, b], c) => { const x = c.charCodeAt(0); return [Math.imul(a ^ x, 2654435761), Math.imul(b ^ x, 1597334677)]; }, [0xdeadbeef, 0x41c6ce57]);
    const m = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909), n = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return b64([...nombre(n >>> 0, 4), ...nombre((m >>> 0) & 0xffff, 2)]);
  };
  // Somme de contrôle de 24 bits : un texte tronqué ou modifié est refusé. Le format 1, sans elle, reste lisible.
  const controle = os => octets(hache(os.reduce((t, o) => t + String.fromCharCode(o), ""))).slice(0, 3);
  const scelle = os => [VERSION_FORMAT, ...controle(os), ...os];
  // cle = « millisecondes-graine » pour une partie jouée ici ; une partie reçue garde l'identifiant et la date d'origine.
  const idDe = p => p.id ?? hache(p.cle);
  const dateDe = p => p.date ?? (Math.floor(parseInt(p.cle, 10) / 1000) || 0);

  // Paquet = { page, total, joueurs: [{ nom, uid? }], parties: [{ id, date, qui, roles, gagnants, pts }] } ; qui = positions dans joueurs.
  const paquet = (journal, registre, page = 1, total = 1) => {
    const ids = [...new Set(journal.flatMap(p => p.ids))], fiche = id => { const j = registre.find(x => x.id === id); return { nom: j ? (G.classe(j) ? j.ref : j.nom.trim()) : "", ...(j?.uid ? { uid: j.uid } : {}) }; };
    return { page, total, joueurs: ids.map(fiche), parties: journal.map(p => ({ id: idDe(p), date: dateDe(p), qui: p.ids.map(id => ids.indexOf(id)), roles: p.roles, gagnants: p.gagnants, pts: p.pts })) };
  };
  const encode = ({ page, total, joueurs, parties }) => "S." + b64(scelle([
    page, total, joueurs.length,
    ...joueurs.flatMap(j => { const n = [...new TextEncoder().encode(j.nom)]; return [n.length + (j.uid ? 128 : 0), ...(j.uid ? octets(j.uid) : []), ...n]; }),
    ...parties.flatMap(p => [...octets(p.id), ...nombre(p.date, 4), p.qui.length, ...p.qui.flatMap((q, i) => [q, ROLES.indexOf(p.roles[i]) << 6 | (p.gagnants.includes(i) ? 32 : 0) | p.pts[i] - PTS_MIN])])
  ]));
  // Rend null si le texte n'est pas un partage de scores entier et cohérent.
  const decode = texte => {
    const m = /(?:^|#)S\.([\w-]+)$/.exec(texte.trim());
    if (!m) return null;
    try {
      const os = octets(m[1]); let i = 0;
      const prend = n => { if (i + n > os.length) throw new Error("incomplet"); return os.slice(i, i += n); }, un = () => prend(1)[0], verifie = x => { if (!x) throw new Error("incohérent"); };
      const lu = (n, f) => Array.from({ length: n }, f);
      const v = un(); verifie(v === 1 || v === VERSION_FORMAT);
      if (v === VERSION_FORMAT) { const c = prend(3); verifie(String(c) === String(controle(os.slice(i)))); }
      const page = un(), total = un(); verifie(page >= 1 && page <= total);
      const joueurs = lu(un(), () => {
        const t = un(), uid = t & 128 ? b64(prend(9)) : null, nom = G.propre(new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(prend(t & 127))));
        verifie(nom.length <= 24); return { nom, ...(uid ? { uid } : {}) };
      });
      const parties = [];
      while (i < os.length) {
        const id = b64(prend(6)), date = somme(prend(4)), n = un(), xs = lu(n, () => prend(2));
        const p = { id, date, qui: xs.map(x => x[0]), roles: xs.map(x => ROLES[x[1] >> 6]), gagnants: xs.flatMap((x, k) => x[1] & 32 ? [k] : []), pts: xs.map(x => (x[1] & 31) + PTS_MIN) };
        verifie(n >= 3 && n <= 100 && p.roles.every(Boolean) && p.qui.every(q => q < joueurs.length) && new Set(p.qui).size === n && p.gagnants.length && p.gagnants.length < n);
        parties.push(p);
      }
      verifie(parties.length);
      return { page, total, joueurs, parties };
    } catch { return null; }
  };

  // Un texte annoncé comme des scores, mais illisible : à signaler plutôt qu'à ignorer.
  const abime = texte => /(?:^|#)S\./.test(texte.trim()) && !decode(texte);

  // Ajoute au registre et au journal les parties encore inconnues. Un joueur est reconnu par son identifiant, sinon par son nom, sinon créé parmi les absents.
  const importe = (s, { joueurs, parties }) => {
    const connues = new Set(s.journal.map(idDe)), neuves = parties.filter((p, i) => !connues.has(p.id) && parties.findIndex(q => q.id === p.id) === i);
    const utiles = new Set(neuves.flatMap(p => p.qui));
    const [t, ids] = joueurs.reduce(([t, ids], j, q) => {
      if (!utiles.has(q)) return [t, [...ids, null]];
      if (!j.nom) return [{ ...t, suiv: t.suiv + 1 }, [...ids, t.suiv]]; // joueur supprimé chez l'expéditeur : il compte dans l'Elo, sans fiche
      const r = G.reconnait(t, j, ids);
      return [r.s, [...ids, r.id]];
    }, [s, []]);
    const entrees = neuves.map(p => ({ cle: p.id, id: p.id, date: p.date, ids: p.qui.map(q => ids[q]), roles: p.roles, gagnants: p.gagnants, pts: p.pts }));
    const u = entrees.reduce((r, p) => G.compte(r, p.ids, p.pts, p.gagnants, 1), t);
    // L'Elo dépend de l'ordre des parties : le journal reste trié par date, puis par identifiant, donc identique sur tous les téléphones.
    const journal = [...s.journal, ...entrees].sort((a, b) => dateDe(a) - dateDe(b) || (idDe(a) < idDe(b) ? -1 : 1));
    return { s: neuves.length ? { ...u, journal } : s, ajoutees: neuves.length, deja: parties.length - neuves.length };
  };
  // Répartit les parties, de la plus récente à la plus ancienne, en lots dont chacun satisfait tient(lot).
  const lots = (journal, tient) => [...journal].reverse().reduce((ls, p) => {
    const dernier = ls.at(-1);
    return dernier && tient([p, ...dernier]) ? [...ls.slice(0, -1), [p, ...dernier]] : [...ls, [p]];
  }, []);
  return { hache, idDe, dateDe, paquet, encode, decode, abime, importe, lots };
})();
