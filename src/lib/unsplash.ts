/**
 * Recherche des petites images de décor sur Unsplash (facultatif).
 * Sans UNSPLASH_ACCESS_KEY, ou en cas d'erreur, on renvoie simplement null :
 * le lecteur affichera seulement la légende en petites capitales.
 */
import "server-only";
import type { ImageDecor } from "./types";

/** Paramètre exigé par Unsplash sur les liens de crédit. */
const UTM = "utm_source=les_soirs_de_mayfair&utm_medium=referral";

interface PhotoUnsplash {
  color?: string;
  alt_description?: string | null;
  urls: { raw: string; regular: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

export async function chercherImageDecor(requete: string): Promise<ImageDecor | null> {
  const cle = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (!cle) return null;

  try {
    const url = new URL("https://api.unsplash.com/search/photos");
    url.searchParams.set("query", requete);
    url.searchParams.set("orientation", "landscape");
    url.searchParams.set("per_page", "1");
    url.searchParams.set("content_filter", "high");

    const reponse = await fetch(url, {
      headers: { Authorization: `Client-ID ${cle}`, "Accept-Version": "v1" },
      signal: AbortSignal.timeout(8000),
    });
    if (!reponse.ok) {
      console.warn(`[unsplash] Réponse ${reponse.status} pour « ${requete} »`);
      return null;
    }
    const donnees = (await reponse.json()) as { results?: PhotoUnsplash[] };
    const photo = donnees.results?.[0];
    if (!photo) return null;

    // Unsplash demande de signaler chaque photo réellement affichée (« download tracking »).
    fetch(photo.links.download_location, {
      headers: { Authorization: `Client-ID ${cle}` },
      signal: AbortSignal.timeout(8000),
    }).catch(() => {});

    // Bandeau fin : on demande directement une image recadrée et légère.
    const separateur = photo.urls.raw.includes("?") ? "&" : "?";
    return {
      url: `${photo.urls.raw}${separateur}w=1400&h=480&fit=crop&auto=format&q=70`,
      auteur: photo.user.name,
      lienAuteur: `${photo.user.links.html}?${UTM}`,
      lienPhoto: `https://unsplash.com/?${UTM}`,
      couleur: photo.color,
      description: photo.alt_description ?? undefined,
    };
  } catch (erreur) {
    console.warn(`[unsplash] Recherche impossible pour « ${requete} » :`, erreur);
    return null;
  }
}
