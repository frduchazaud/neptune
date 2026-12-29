// Classement Elo : fonctions pures. Les cotes ne sont jamais stockées, elles se recalculent en repliant le journal
// des parties : annuler une fin de partie retire une entrée, changer un paramètre recalcule tout l'historique.
// Une entrée = { cle, ids, roles, gagnants, pts } ; gagnants = positions dans ids.
//
// Une partie vaut autant de duels qu'il y a de couples (gagnant, perdant). Les coéquipiers ne s'affrontent pas.
//   attendu(a, b) = 1 / (1 + 10^((b - a) / 400))
//   variation(i)  = K / (n - 1) * somme sur les adversaires j de (résultat(i, j) - attendu(cote i, cote j))
// La somme des variations est nulle : les points gagnés par les uns sont perdus par les autres.
globalThis.Elo = (() => {
  const DEPART = 1500, K = 32, ECHELLE = 400;
  const attendu = (a, b) => 1 / (1 + 10 ** ((b - a) / ECHELLE));
  const variations = (cotes, gagnants) => {
    const gagne = cotes.map((_, i) => gagnants.includes(i)), k = K / (cotes.length - 1);
    return cotes.map((a, i) => cotes.reduce((v, b, j) => gagne[i] === gagne[j] ? v : v + k * ((gagne[i] ? 1 : 0) - attendu(a, b)), 0));
  };
  const VIDE = { elo: DEPART, meilleur: DEPART, variation: 0, parties: 0, victoires: 0, pts: 0, serie: 0, roles: {} };
  const suite = (f, { roles, gagnants, pts }, i, v) => {
    const g = gagnants.includes(i), r = f.roles[roles[i]] ?? [0, 0], elo = f.elo + v;
    return {
      elo, meilleur: Math.max(f.meilleur, elo), variation: v, parties: f.parties + 1, victoires: f.victoires + g, pts: f.pts + pts[i],
      serie: g ? Math.max(f.serie, 0) + 1 : Math.min(f.serie, 0) - 1, roles: { ...f.roles, [roles[i]]: [r[0] + 1, r[1] + g] }
    };
  };
  // journal -> { id: fiche }
  const fiches = journal => journal.reduce((fs, p) => {
    const avant = p.ids.map(id => fs[id] ?? VIDE), vs = variations(avant.map(f => f.elo), p.gagnants);
    return { ...fs, ...Object.fromEntries(p.ids.map((id, i) => [id, suite(avant[i], p, i, vs[i])])) };
  }, {});
  // Rang par cote arrondie, puis points. Sans partie au journal, un joueur a une fiche nulle et passe après les autres.
  const classement = (joueurs, journal) => {
    const fs = fiches(journal), cote = j => fs[j.id] ? Math.round(fs[j.id].elo) : -Infinity;
    const xs = [...joueurs].sort((a, b) => (cote(b) > cote(a)) - (cote(b) < cote(a)) || b.pts - a.pts || a.ref.localeCompare(b.ref, "fr"));
    return xs.map(j => ({ ...j, nom: j.ref, fiche: fs[j.id] ?? null, rang: fs[j.id] ? 1 + xs.filter(x => cote(x) > cote(j)).length : null }));
  };
  return { DEPART, K, ECHELLE, attendu, variations, fiches, classement };
})();
