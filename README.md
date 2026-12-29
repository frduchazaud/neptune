# Neptune

Application destinée uniquement à un usage privé par la famille de son auteur. Usage interdit aux tiers. Voir [LICENSE.txt](LICENSE.txt).

This application is intended solely for private use by its author's family. Use by third parties is prohibited. See [LICENSE.txt](LICENSE.txt).

Site statique, sans serveur ni étape de build. Déposer ce dossier tel quel sur un hébergement HTTPS (GitHub Pages, Netlify, Cloudflare Pages).

- `version.js` : version affichée en bas de page, incrémentée à chaque commit par `.githooks/pre-commit`. À activer une fois par copie du dépôt : `git config core.hooksPath .githooks`.
- `mots.js` : 568 paires par thème. Ajouter uniquement à la fin du dernier thème : les codes de partie désignent une paire par sa position.
- `regles.js` : noyau pur (donne déterministe, votes, victoire, points, code de partie).
- `joueurs.js` : registre pur des joueurs (mémoire et scores).
- `reprise.js` : conversion des sauvegardes de la version 1 vers la version 2.
- `elo.js` : classement Elo, recalculé en repliant le journal des parties.
- `scores.js` : partage des parties terminées (format binaire, identifiants, import sans doublon).
- `maj.js` : recharge l'accueil quand une nouvelle version est installée.
- `scan.js` : lecture des QR codes (détecteur du navigateur, sinon jsQR).
- `lib/` : qrcode-generator (MIT) et jsQR (Apache-2.0), copiés pour fonctionner hors connexion.
- `aube.js` : lever du jour de l'accueil, fonctions pures du temps : soleil visible, houle, couleurs.
- `app.js` : état -> vue -> message -> état.
- `index.html` : porte la balise `noindex`. Ne pas bloquer le site par un robots.txt : les moteurs ne pourraient plus lire cette balise.
- `test.js` : `node test.js`, 20 000 parties aléatoires.
