// Reprise des sauvegardes de la version 1 (autres noms de rôles, autre clé de stockage) vers la version 2.
// Pur : reçoit l'ancien état, rend le nouveau. Les anciens noms ne sont reconnus que par leurs premières lettres.
globalThis.Reprise = (() => {
  const traduit = (table, taille) => x => table[String(x).slice(0, taille)] ?? x;
  const role = traduit({ c: "marin", u: "sirene", w: "naufrage" }, 1);
  const camp = traduit({ c: "marins", i: "intrus", w: "naufrage" }, 1);
  const special = traduit({ ju: "amiral", am: "encordes", ve: "kraken", du: "corsaires", fa: "hollandais", bo: "ressac", fo: "brulot", mi: "scaphandrier" }, 2);
  const champ = traduit({ bo: "ressacUse", du: "corsaires", fo: "brulot" }, 2);
  const config = c => c && { ...c, sp: (c.sp ?? []).map(special) };
  // La donne se recalcule depuis sa configuration : inutile de traduire ses champs un par un.
  const partie = donne => g => {
    if (!g) return g;
    const cfg = config(g.cfg), h = Object.fromEntries(Object.entries(g).map(([k, v]) => [champ(k), v]));
    return { ...h, cfg, d: donne(cfg), attente: g.attente.map(x => x.t[0] === "v" ? { ...x, t: "kraken" } : x), fin: g.fin && { ...g.fin, camp: camp(g.fin.camp) } };
  };
  const convertit = (s, donne) => s?.v !== 1 ? s : {
    ...s, v: 2, sp: (s.sp ?? []).map(special), g: partie(donne)(s.g), passe: (s.passe ?? []).map(partie(donne)),
    journal: (s.journal ?? []).map(p => ({ ...p, roles: p.roles.map(role) })), ...(s.invite ? { invite: { ...s.invite, cfg: config(s.invite.cfg) } } : {})
  };
  // L'ancienne sauvegarde se reconnaît à sa forme, car d'autres sites partagent parfois le même stockage.
  const lit = texte => { try { return JSON.parse(texte); } catch { return null; } };
  const ancienne = s => s?.v === 1 && Array.isArray(s.joueurs) && typeof s.ecran === "string" && typeof s.suiv === "number";
  const cles = stockage => Object.keys(stockage).filter(k => k.endsWith("-v1") && ancienne(lit(stockage.getItem(k))));
  const cherche = stockage => cles(stockage).map(k => lit(stockage.getItem(k)))[0] ?? null;
  return { convertit, cles, cherche };
})();
