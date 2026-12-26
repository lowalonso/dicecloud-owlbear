// O navegador e o Owlbear podem guardar arquivos antigos. O manifest do site diz qual é a versão publicada;
// a versão em uso é o ?v= com que este arquivo foi carregado.
const EM_USO = new URL(import.meta.url).searchParams.get("v");

/** A versão publicada, se for mais nova que a em uso. */
export async function versaoNova() {
  try {
    const r = await fetch(new URL("./manifest.json?v=1.3.0", location.href).href + `?t=${Date.now()}`, { cache: "no-store" });
    const { version } = await r.json();
    return EM_USO && version.localeCompare(EM_USO, undefined, { numeric: true }) > 0 ? version : null;
  } catch { return null; } // sem rede: segue com a que tem
}

/** Reabre a página na versão nova, mantendo os outros parâmetros (o Owlbear usa o obrref). false se já tentou. */
export function trocarPara(versao) {
  const u = new URL(location.href);
  if (u.searchParams.get("v") === versao) return false;
  u.searchParams.set("v", versao);
  location.replace(u.href);
  return true;
}
