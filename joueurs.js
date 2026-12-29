// Registre des joueurs : fonctions pures sur { joueurs, absents, suiv }.
// joueurs = la table, dans l'ordre ; absents = les joueurs connus qui ne jouent pas en ce moment.
// Un joueur = { id, nom, ref, pts, parties, victoires, uid? } ; uid = identifiant de son QR code personnel ; ref = le nom sous lequel ses scores ont été gagnés.
globalThis.Registre = (() => {
  const norme = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const complete = j => ({ ...j, ref: j.ref ?? j.nom, pts: j.pts || 0, parties: j.parties || 0, victoires: j.victoires || 0 });
  const neuf = (id, nom) => complete({ id, nom });
  const classe = j => j.parties > 0 || j.pts !== 0;
  // anonyme = « Joueur 4 » pas encore nommé, une place à prendre ; provisoire = anonyme qui n'a rien à garder.
  const anonyme = j => !j.uid && /^(joueur \d+)?$/.test(norme(j.nom));
  const provisoire = j => !classe(j) && anonyme(j);
  const tous = s => [...s.joueurs, ...s.absents];
  const change = (s, id, f) => { const g = xs => xs.map(j => j.id === id ? f(j) : j); return { ...s, joueurs: g(s.joueurs), absents: g(s.absents) }; };
  const nomLibre = s => { const pris = new Set(tous(s).map(j => norme(j.nom))); let k = 1; while (pris.has(`joueur ${k}`)) k++; return `Joueur ${k}`; };
  const archive = j => classe(j) ? { ...j, nom: j.ref } : { ...j, nom: j.nom.trim(), ref: j.nom.trim() };

  const ajoute = s => ({ ...s, joueurs: [...s.joueurs, neuf(s.suiv, nomLibre(s))], suiv: s.suiv + 1 });
  // Quitter la table : un joueur nommé ou classé reste connu, un « Joueur 4 » jamais utilisé disparaît.
  const retire = (s, id) => {
    const j = s.joueurs.find(x => x.id === id);
    return !j ? s : { ...s, joueurs: s.joueurs.filter(x => x !== j), absents: provisoire(j) ? s.absents : [...s.absents, archive(j)] };
  };
  // Venir à la table : prend la place du premier « Joueur n », sinon s'ajoute à la fin. Un « Joueur n » qui a déjà joué garde ses scores parmi les absents.
  const rappelle = (s, id) => {
    const j = s.absents.find(x => x.id === id), k = s.joueurs.findIndex(j && anonyme(j) ? provisoire : anonyme);
    const parti = s.joueurs[k], absents = s.absents.filter(x => x !== j);
    return !j ? s : { ...s, absents: parti && classe(parti) ? [...absents, archive(parti)] : absents, joueurs: k < 0 ? [...s.joueurs, j] : s.joueurs.map((x, i) => i === k ? j : x) };
  };
  const taille = (s, n) => {
    let t = s;
    while (t.joueurs.length < n) t = ajoute(t);
    while (t.joueurs.length > n) t = retire(t, t.joueurs.at(-1).id);
    return t;
  };

  // Un nom vient d'être saisi. Rend l'état résolu, ou { conflit: id } si seul l'utilisateur peut trancher.
  const valide = (s, id) => {
    const j = s.joueurs.find(x => x.id === id);
    if (!j) return { s };
    const n = norme(j.nom);
    if (!n) return { s: change(s, id, x => ({ ...x, nom: classe(x) ? x.ref : nomLibre(s) })) };
    if (classe(j) && n === norme(j.ref)) return { s: j.nom.trim() === j.ref ? s : change(s, id, x => ({ ...x, nom: x.nom.trim(), ref: x.nom.trim() })) };
    const connu = s.absents.find(x => norme(x.nom) === n);
    if (connu) return { s: {
      ...s, joueurs: s.joueurs.map(x => x === j ? connu : x),
      absents: [...s.absents.filter(x => x !== connu), ...(classe(j) ? [archive(j)] : [])]
    } };
    return classe(j) ? { s, conflit: id } : { s };
  };
  const valideTous = s => s.joueurs.reduce((r, j) => r.conflit ? r : valide(r.s, j.id), { s });
  const renomme = (s, id) => change(s, id, j => ({ ...j, nom: j.nom.trim(), ref: j.nom.trim() }));
  const restaure = (s, id) => change(s, id, j => ({ ...j, nom: j.ref }));
  const remplace = (s, id) => {
    const j = s.joueurs.find(x => x.id === id);
    return !j ? s : { ...s, joueurs: s.joueurs.map(x => x === j ? neuf(s.suiv, j.nom.trim()) : x), absents: [...s.absents, archive(j)], suiv: s.suiv + 1 };
  };
  const doublon = s => s.joueurs.find((j, i) => s.joueurs.findIndex(x => norme(x.nom) === norme(j.nom)) < i)?.nom;

  // sens = 1 à la fin d'une partie, -1 quand cette fin est annulée.
  const compte = (s, ids, pts, gagnants, sens) => ids.reduce((t, id, i) => change(t, id, j => ({
    ...j, ref: classe(j) ? j.ref : j.nom.trim(), pts: j.pts + sens * pts[i], parties: j.parties + sens, victoires: j.victoires + (gagnants.includes(i) ? sens : 0)
  })), s);
  const oublie = (s, id) => ({ ...s, joueurs: s.joueurs.filter(j => j.id !== id), absents: s.absents.filter(j => j.id !== id) });
  const zero = s => { const z = xs => xs.map(j => ({ ...j, nom: classe(j) ? j.ref : j.nom, pts: 0, parties: 0, victoires: 0 })); return { ...s, joueurs: z(s.joueurs), absents: z(s.absents) }; };

  // QR code personnel : « J.identifiant.nom », nom en base64url (UTF-8).
  const propre = nom => String(nom).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  const encodeBadge = ({ uid, nom }) => `J.${uid}.${btoa(String.fromCharCode(...new TextEncoder().encode(nom))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  const decodeBadge = texte => {
    const m = /(?:^|#)J\.([\w-]{12})\.([\w-]{1,140})$/.exec(texte.trim());
    if (!m) return null;
    try {
      const o = Uint8Array.from(atob(m[2].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      const nom = propre(new TextDecoder("utf-8", { fatal: true }).decode(o));
      return nom && nom.length <= 24 ? { uid: m[1], nom } : null;
    } catch { return null; }
  };
  // « Zoé », ou « Zoé 2 » si un autre joueur que celui-ci s'appelle déjà Zoé.
  const nomUnique = (s, joueur, nom, k = 1) => {
    const essai = k < 2 ? nom : `${nom.slice(0, 20).trim()} ${k}`;
    return tous(s).some(j => j !== joueur && norme(j.nom) === norme(essai)) ? nomUnique(s, joueur, nom, k + 1) : essai;
  };
  // Met à la table le joueur d'un QR code. Reconnu par son identifiant, sinon par son nom s'il n'a encore jamais été flashé.
  // Rend { s, id, statut } ; statut = "ajoute", "deja" (à la table) ou "plein".
  const flashe = (s, { uid, nom }, max) => {
    const connu = tous(s).find(j => j.uid === uid) ?? tous(s).find(j => !j.uid && !anonyme(j) && norme(j.nom) === norme(nom));
    const libre = nomUnique(s, connu, nom);
    const j = { ...(connu ?? neuf(s.suiv, libre)), uid, nom: libre, ref: libre };
    if (s.joueurs.includes(connu)) return { s: change(s, j.id, () => j), id: j.id, statut: "deja" };
    if (s.joueurs.length >= max && !s.joueurs.some(anonyme)) return { s, id: null, statut: "plein" };
    const t = connu ? s : { ...s, suiv: s.suiv + 1 };
    return { s: rappelle({ ...t, absents: [...t.absents.filter(x => x !== connu), j] }, j.id), id: j.id, statut: "ajoute" };
  };
  // Le propriétaire du téléphone a changé de nom : son joueur prend le nouveau dans tout le registre, scores compris.
  // Il est retrouvé par son identifiant, sinon par son ancien nom, sinon par le nouveau.
  const identifie = (s, ancien, { uid, nom }) => {
    const parNom = n => n && tous(s).find(j => !j.uid && !anonyme(j) && norme(j.nom) === norme(n));
    const j = tous(s).find(x => x.uid === uid) ?? parNom(ancien) ?? parNom(nom), libre = j && nomUnique(s, j, nom);
    return j ? change(s, j.id, x => ({ ...x, uid, nom: libre, ref: libre })) : s;
  };
  // Joueur cité dans des scores reçus : identifiant, sinon même nom, sinon nouveau joueur parmi les absents. pris = déjà attribués dans ce lot.
  const reconnait = (s, { uid, nom }, pris) => {
    const libres = tous(s).filter(j => !pris.includes(j.id));
    const j = (uid && libres.find(x => x.uid === uid)) || libres.find(x => (!uid || !x.uid) && norme(classe(x) ? x.ref : x.nom) === norme(nom));
    if (j) return { s: uid && !j.uid ? change(s, j.id, x => ({ ...x, uid })) : s, id: j.id };
    const n = { ...neuf(s.suiv, nomUnique(s, null, nom)), ...(uid ? { uid } : {}) };
    return { s: { ...s, absents: [...s.absents, n], suiv: s.suiv + 1 }, id: n.id };
  };
  // Fin d'une série de scans : les places « Joueur 4 » restées vides disparaissent, s'il reste assez de monde.
  const sansVides = (s, min) => { const vides = s.joueurs.filter(anonyme); return s.joueurs.length - vides.length < min ? s : vides.reduce((t, j) => retire(t, j.id), s); };
  // Compose la table avec ces joueurs connus, dans cet ordre ; ceux qui la quittent restent connus.
  const attable = (s, ids) => {
    const t = s.joueurs.filter(j => !ids.includes(j.id)).reduce((r, j) => retire(r, j.id), s);
    return { ...t, joueurs: ids.map(id => tous(t).find(j => j.id === id)).filter(Boolean), absents: t.absents.filter(j => !ids.includes(j.id)) };
  };
  // Le propriétaire du téléphone parmi des joueurs : par identifiant, sinon par son nom saisi à la main.
  const soi = (js, moi) => moi && (js.find(j => j.uid === moi.uid) ?? js.find(j => !j.uid && norme(j.nom) === norme(moi.nom)));
  // Ma place dans une partie reçue, ou -1 si le moindre doute subsiste : se tromper montrerait le mot d'un autre.
  // Mon identifiant d'abord ; sinon mon nom, s'il désigne une seule place sans identifiant et qu'aucun homonyme (« Ada » et « Ada 2 ») n'est à la table.
  const place = (moi, noms, ids) => {
    if (!moi) return -1;
    const seule = xs => xs.length === 1 ? xs[0] : -1, indices = (xs, f) => (xs ?? []).flatMap((x, i) => f(x, i) ? [i] : []);
    const parId = indices(ids, x => x === moi.uid.slice(0, 4));
    if (parId.length) return seule(parId);
    const n = norme(moi.nom), base = norme(moi.nom.slice(0, 20)), homonyme = x => x === n || (x.startsWith(`${base} `) && /^\d+$/.test(x.slice(base.length + 1)));
    const i = seule(indices(noms, x => homonyme(norme(x))));
    return i >= 0 && norme(noms[i]) === n && !ids?.[i] ? i : -1;
  };
  return { place, propre, encodeBadge, decodeBadge, flashe, identifie, reconnait, sansVides, attable, soi, complete, neuf, classe, anonyme, provisoire, tous, ajoute, retire, rappelle, taille, valide, valideTous, renomme, restaure, remplace, doublon, compte, oublie, zero };
})();
