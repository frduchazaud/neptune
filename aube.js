// Lever du jour sur la grande image de l'accueil. Fonctions pures du temps (secondes), échantillonnées en étapes CSS.
// Une seule grandeur commande teintes et luminances : visible(t), la part du disque solaire au-dessus de l'eau (0 à 1).
// La houle commande les mouvements : les vagues avancent, et navire et nageurs suivent la surface sous eux.
const Aube = (() => {
  // Déroulé : NUIT sous les étoiles, soleil en place à LEVER, page allumée en ALLUME, PAUSE, puis nom et salut pendant SALUT.
  const NUIT = 1, LEVER = 7.2, ALLUME = 1, PAUSE = 1, SALUT = 3.2, NOM = LEVER + ALLUME + PAUSE, FIN = NOM + SALUT;
  const SOLEIL = { x: 318, y: 112, r: 46, bas: 82 };
  const PI2 = 2 * Math.PI, borne = x => Math.min(1, Math.max(0, x)), doux = x => { const u = borne(x); return u * u * (3 - 2 * u); };
  const mod = (a, n) => ((a % n) + n) % n;
  const moyenne = (f, a, b, n = 24) => Array.from({ length: n }, (_, i) => f(a + (i + .5) * (b - a) / n)).reduce((x, y) => x + y, 0) / n;

  /* Houle : même profil que les tracés « vague ». Chaque couche avance d'un nombre entier de longueurs d'onde, donc finit sur l'image fixe. */
  const ONDE = 80, COUCHES = [{ y: 134, d: 10, tours: 1 }, { y: 196, d: 30, tours: 2 }, { y: 222, d: 5, tours: 3 }];
  const profil = x => { const k = mod(x, ONDE) / 40, u = k % 1; return (k >= 1 ? 26 : -26) * u * (1 - u); };
  const elan = t => { const a = 1.2, b = 1.8, v = FIN - (a + b) / 2, u = Math.min(FIN, Math.max(0, t)); // départ et arrêt progressifs
    return (u < a ? u * u / (2 * a) : u < FIN - b ? u - a / 2 : v - (FIN - u) ** 2 / (2 * b)) / v; };
  const avance = (c, t) => c.tours * ONDE * elan(t);
  const eau = (c, x, t) => c.y + profil(x + c.d - avance(c, t));
  const ecart = (c, x, t) => eau(c, x, t) - eau(c, x, 0);

  /* Soleil */
  const hauteur = t => SOLEIL.bas * (1 - borne((t - NUIT) / (LEVER - NUIT))) ** 1.5;
  const surface = t => Array.from({ length: 2 * SOLEIL.r }, (_, i) => i + .5 - SOLEIL.r).reduce((a, dx) => { const y = SOLEIL.y + hauteur(t), c = Math.sqrt(SOLEIL.r ** 2 - dx ** 2); return a + Math.max(0, Math.min(y + c, eau(COUCHES[0], SOLEIL.x + dx, t)) - (y - c)); }, 0);
  const pleine = surface(LEVER), visible = t => t >= LEVER ? 1 : borne(surface(t) / pleine);

  /* Couleurs en fonction de la part visible v */
  const palier = table => v => { const i = Math.max(1, table.findIndex(([s]) => s >= v)), [a, ca] = table[i - 1], [b, cb] = table[i]; return ca.map((c, k) => c + (cb[k] - c) * (v - a) / (b - a)); };
  const rvb = c => `rgb(${c.map(Math.round).join()})`;
  const DISQUE = palier([[0, [255, 40, 20]], [.12, [255, 58, 26]], [.28, [255, 132, 48]], [.45, [255, 212, 104]], [.62, [255, 243, 207]], [1, [255, 243, 207]]]);
  // Ciel : bleu nuit, violet, rouge, orange, puis la teinte du jour. Haut et horizon.
  const HAUT = palier([[0, [8, 14, 52]], [.14, [44, 24, 92]], [.34, [128, 40, 92]], [.6, [232, 112, 78]], [1, [255, 176, 138]]]);
  const HORIZON = palier([[0, [30, 48, 118]], [.14, [122, 58, 146]], [.34, [226, 66, 62]], [.6, [255, 158, 74]], [1, [255, 230, 184]]]);
  // Lumière reçue par chaque objet (rouge, vert, bleu), multipliée par sa couleur propre : clair de lune, aube, plein jour.
  const LUMIERE = palier([[0, [.26, .32, .6]], [.14, [.4, .34, .62]], [.34, [.72, .48, .56]], [.6, [.92, .76, .7]], [1, [1, 1, 1]]]);
  const astres = v => 1 - doux(v / .42), refletSoleil = v => .85 * doux(v / .3), refletLune = v => .8 * (1 - doux(v / .3)), halo = v => doux(v / .15) * (1 - .55 * v);

  /* Sirène : elle entre quand la moitié du disque solaire est sortie de l'eau. Elle arrive vite, freine et plane. Battement plus rapide en vol ; chaque coup d'aile la soulève. */
  const emerge = t => surface(t) / (Math.PI * SOLEIL.r ** 2), ENTREE = Array.from({ length: 100 * LEVER }, (_, i) => i / 100).find(t => emerge(t) >= .5);
  const depuis = t => Math.max(0, t - ENTREE), vol = t => (1 - borne(depuis(t) / 3)) ** 2.2, battements = t => 1.25 * depuis(t) + 1.9 * (1 - (1 - borne(depuis(t) / 3)) ** 3), TOURS = Math.round(battements(FIN));
  const phase = t => PI2 * battements(t) * TOURS / battements(FIN), calme = t => 1 - doux((t - FIN + 1.2) / 1.2);
  const aile = t => (26 + 16 * vol(t)) * (1 - Math.cos(phase(t))) / 2 * (.35 + .65 * calme(t));
  const sirene = t => { const v = vol(t); return `transform:translate(${n(-342 * v)}px,${n((-2.6 * Math.sin(phase(t) - .7) - 2.6 * Math.sin(.7) + 2.5 * Math.sin(PI2 * t / 4.1)) * calme(t) * doux(depuis(t) / .4) + 16 * v * (1 - v) * 2)}px) rotate(${n(14 * v)}deg)`; };

  const n = x => +x.toFixed(2) || 0;
  const [LOIN, MILIEU, PRES] = COUCHES;
  const barque = t => { const a = moyenne(x => ecart(MILIEU, x, t), 100, 150), b = moyenne(x => ecart(MILIEU, x, t), 245, 295); return `transform:translateY(${n(.45 * (a + b) / 2)}px) rotate(${n(Math.atan2(b - a, 145) * 180 / Math.PI * .9)}deg)`; };
  const nageur = x => t => `transform:translateY(${n(.55 * moyenne(u => ecart(PRES, u, t), x - 16, x + 16))}px) rotate(${n((ecart(PRES, x + 14, t) - ecart(PRES, x - 14, t)) * .16)}deg)`;
  const kraken = t => `transform:rotate(${n(6 * Math.sin(PI2 * elan(t) * 2.5) * doux(t) * calme(t))}deg)`;
  // Rides brillantes : chaque groupe s'allume quand la pente de la vague renvoie la lumière.
  const RIDES = [0, 1, 2], ride = k => t => { const a = PI2 * (3 * COUCHES[1].tours * elan(t) + k / 3); return `opacity:${n(.62 + .38 * Math.cos(a))};transform:translateX(${n(1.6 * Math.sin(a))}px)`; };

  // Teintes et luminances : [élément, étape, valeur au temps t]. Peu d'éléments changent de style, pour rester fluide sur un téléphone.
  const en = f => t => f(visible(t));
  const LUEURS = [
    [".c-haut", "haut", en(v => `stop-color:${rvb(HAUT(v))}`)], [".c-horizon", "horizon", en(v => `stop-color:${rvb(HORIZON(v))}`)],
    [".c-disque", "disque", en(v => `stop-color:${rvb(DISQUE(v))};fill:${rvb(DISQUE(v))}`)], [".c-lumiere", "lumiere", en(v => `flood-color:${rvb(LUMIERE(v).map(x => 255 * x))}`)],
    [".halo", "halo", en(v => `opacity:${n(halo(v))}`)], [".astres", "astres", en(v => `opacity:${n(astres(v))}`)],
    [".du-soleil", "dusoleil", en(v => `opacity:${n(refletSoleil(v))};fill:${rvb(DISQUE(v))}`)], [".de-lune", "delune", en(v => `opacity:${n(refletLune(v))}`)]
  ];
  const cles = (nom, f, duree, pas) => { const N = Math.round(duree * pas); return `@keyframes ${nom}{${Array.from({ length: N + 1 }, (_, i) => `${+(100 * i / N).toFixed(3)}%{${f(duree * i / N)}}`).join("")}}`; };
  const MOUVEMENTS = [
    [".soleil", "soleil", t => `transform:translateY(${n(hauteur(t))}px)`, LEVER, 12],
    [".nuage", "nuage", t => `transform:translateX(${n(-18 * (1 - visible(t)))}px)`, LEVER, 10],
    [".lune", "lune", t => { const v = visible(t); return `transform:translate(${n(-14 * v)}px,${n(12 * v)}px)`; }, LEVER, 10],
    ...COUCHES.map((c, i) => [`.flot${i}`, `flot${i}`, t => `transform:translateX(${n(avance(c, t))}px)`, FIN, 10]),
    [".barque", "barque", barque, FIN, 12], [".neptune", "neptune", nageur(340), FIN, 12], [".epave", "epave", nageur(42), FIN, 12], [".kraken", "kraken", kraken, FIN, 10],
    ...RIDES.map(k => [`.ride${k}`, `ride${k}`, ride(k), FIN, 12]),
    [".vol", "vol", sirene, FIN, 24], [".aile", "aile", t => `transform:rotate(${n(aile(t))}deg)`, FIN, 24]
  ];
  const styles = () => [
    ...LUEURS.map(([sel, , f]) => `${sel}{${f(LEVER)}}`), // image fixe : le plein jour
    ...RIDES.map(k => `.ride${k}{${ride(k)(FIN)}}`),
    cles("jour", t => `opacity:${n(1 - doux((t - LEVER) / ALLUME))}`, NOM, 15),
    `.scene.ouverture.noire{animation:leve .8s ease-out both paused}.scene.ouverture.vu{animation-play-state:running}.ouverture .eclaire{filter:url(#lumiere)}`,
    `.ouverture~.nuit{animation:jour ${NOM}s linear both paused}.ouverture.vu~.nuit{animation-play-state:running}`,
    ...[...LUEURS.map(([sel, nom, f]) => [sel, nom, f, LEVER, 12]), ...MOUVEMENTS].map(([sel, nom, f, duree, pas]) => `${cles(nom, f, duree, pas)}.ouverture ${sel}{animation:${nom} ${duree}s linear both paused}`)
  ].join("");

  /* Dessin. Le filtre multiplie la couleur propre de chaque forme par la lumière reçue ; soleil, lune, étoiles et reflets n'y passent pas. */
  const filtre = `<filter id="lumiere" filterUnits="userSpaceOnUse" x="0" y="0" width="400" height="240" color-interpolation-filters="sRGB"><feFlood class="c-lumiere" result="l"/><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/></filter>`;
  const eclaire = svg => `<g class="eclaire">${svg}</g>`;
  const lentille = ([x, y, l], i) => `<path class="ride${i % 3}" d="M${x - l} ${y}q${l}-1.900 ${2 * l} 0-${l} 1.900-${2 * l} 0z"/>`;
  const reflets = (source, rides) => `<g class="reflet ${source}">${rides.map(lentille).join("")}</g>`;
  return { NUIT, LEVER, ALLUME, PAUSE, SALUT, NOM, FIN, ENTREE, SOLEIL, COUCHES, visible, emerge, styles, filtre, eclaire, reflets };
})();
if (typeof module !== "undefined") module.exports = Aube;
