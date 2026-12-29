// Lecture de QR codes. Détecteur du navigateur s'il existe, sinon jsQR (chargé à la demande, hors connexion compris).
globalThis.Scan = (() => {
  const charge = src => new Promise((ok, non) => document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: non })));
  let jsqr = null;
  const parJsQR = async source => {
    await (jsqr ??= globalThis.jsQR ? Promise.resolve() : charge("lib/jsQR.js").catch(e => { jsqr = null; throw e; }));
    const l = source.videoWidth || source.width, h = source.videoHeight || source.height, e = Math.min(1, 800 / Math.max(l, h));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(l * e), height: Math.round(h * e) }), x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(source, 0, 0, c.width, c.height);
    return globalThis.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data ?? null;
  };
  const natif = async () => {
    try { return (await globalThis.BarcodeDetector?.getSupportedFormats())?.includes("qr_code") ? new BarcodeDetector({ formats: ["qr_code"] }) : null; } catch { return null; }
  };
  const lecteur = async () => {
    let d = await natif();
    return async source => {
      if (d) try { return (await d.detect(source))[0]?.rawValue ?? null; } catch { d = null; }
      return parJsQR(source);
    };
  };
  const image = async fichier => { const b = await createImageBitmap(fichier); try { return await (await lecteur())(b); } finally { b.close(); } };
  // surTexte(texte) rend true pour arrêter. Rend une fonction d'arrêt qui éteint la caméra.
  const camera = async (video, surTexte) => {
    const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
    let actif = true;
    const arrete = () => { actif = false; flux.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    const boucle = async lit => {
      while (actif) {
        if (video.readyState >= 2) { const t = await lit(video); if (actif && t && surTexte(t)) return arrete(); }
        await new Promise(r => setTimeout(r, 120));
      }
    };
    try { video.srcObject = flux; await video.play(); const lit = await lecteur(); boucle(lit).catch(arrete); } catch (e) { arrete(); throw e; }
    return arrete;
  };
  return { image, camera };
})();
