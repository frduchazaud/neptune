// Mise à jour : cherche une nouvelle version à chaque retour dans l'application, puis recharge la page sur l'accueil, jamais en pleine partie.
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  let avant = sw.controller, prete = false;
  // L'animation d'ouverture n'est jamais coupée : le rechargement attend sa fin, et la page rechargée ne la rejoue pas.
  const anime = () => !!document.querySelector(".scene.ouverture:not(.vu)") || document.getAnimations().some(a => a.playState === "running");
  const essaie = () => {
    if (!prete || !document.querySelector(".trio") || document.querySelector("dialog[open]")) return;
    if (anime()) { setTimeout(essaie, 300); return; }
    prete = false;
    try { sessionStorage.setItem("neptune-vus", [".scene", ".bord"].filter(q => !resteAVoir().includes(q)).join()); } catch { /* l'animation sera rejouée */ }
    location.reload();
  };
  sw.addEventListener("controllerchange", () => { prete = !!avant; avant = sw.controller; essaie(); });
  sw.register("sw.js", { updateViaCache: "none" }).then(r => document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  document.addEventListener("click", () => setTimeout(essaie));
}
