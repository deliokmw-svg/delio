"use client";

/**
 * Affichage d'un épisode : titre, scènes, dialogues, confessionnaux, bulles WhatsApp,
 * bandeaux de décor. Fonctionne aussi pendant le streaming (texte incomplet).
 */
import { memo, useMemo, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { decouperEnSegments, type Segment } from "@/lib/segments";
import type { Decor } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Curseur d'écriture : petit plugin qui ajoute le curseur à la fin     */
/* du dernier paragraphe pendant le streaming.                          */
/* ------------------------------------------------------------------ */
type NoeudHast = { type: string; tagName?: string; children?: NoeudHast[]; properties?: Record<string, unknown> };

function rehypeCurseur() {
  return (arbre: NoeudHast) => {
    let cible: NoeudHast = arbre;
    // On descend dans le dernier élément jusqu'au bloc de texte le plus profond.
    for (;;) {
      const enfants = (cible.children ?? []).filter((n) => n.type === "element");
      const dernier = enfants[enfants.length - 1];
      if (!dernier || ["br", "hr"].includes(dernier.tagName ?? "")) break;
      cible = dernier;
      if (["p", "li", "h1", "h2", "h3", "h4", "td"].includes(dernier.tagName ?? "")) break;
    }
    cible.children = [
      ...(cible.children ?? []),
      { type: "element", tagName: "span", properties: { className: ["curseur-ecriture"] }, children: [] },
    ];
  };
}

/* ------------------------------------------------------------------ */
/* Rendu Markdown avec mise en forme dédiée                             */
/* ------------------------------------------------------------------ */
function texteDuNoeud(noeud: unknown): string {
  const n = noeud as { type?: string; value?: string; children?: unknown[] };
  if (n?.type === "text") return n.value ?? "";
  return (n?.children ?? []).map(texteDuNoeud).join("");
}

const composants: Components = {
  // « ### Scène 1 — Mayfair, 8 h 40 »
  h3({ node, children }) {
    const texte = texteDuNoeud(node);
    const m = texte.match(/^(Sc[èe]ne\s+\d+)\s*[—–:-]\s*(.+)$/i);
    if (m) {
      return (
        <h3 className="scene">
          <span className="petites-caps scene-numero">✦ {m[1]} ✦</span>
          <span className="scene-lieu">{m[2]}</span>
        </h3>
      );
    }
    return (
      <h3 className="scene">
        <span className="scene-lieu">{children}</span>
      </h3>
    );
  },
  h1({ children }) {
    return <h2>{children}</h2>;
  },
  // Dialogue au format théâtre : « **DELIO :** « … » »
  p({ node, children }) {
    const premier = node?.children?.[0] as { type?: string; tagName?: string } | undefined;
    if (premier?.type === "element" && premier.tagName === "strong") {
      const nom = texteDuNoeud(premier).trim();
      const suite = node?.children?.[1] as { type?: string; value?: string } | undefined;
      const deuxPointsDansGras = /:\s*$/.test(nom);
      const deuxPointsApres = suite?.type === "text" && /^\s*:/.test(suite.value ?? "");
      if ((deuxPointsDansGras || deuxPointsApres) && nom.length <= 40) {
        const liste = Array.isArray(children) ? [...children] : [children];
        liste.shift(); // retire le <strong>
        if (deuxPointsApres && typeof liste[0] === "string") liste[0] = liste[0].replace(/^\s*:\s*/, "");
        return (
          <p className="dialogue">
            <span className="petites-caps locuteur">{nom.replace(/\s*:\s*$/, "")}</span>
            {liste}
          </p>
        );
      }
    }
    return <p>{children}</p>;
  },
  a({ href, children }) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  },
  img() {
    return null; // pas d'images dans le texte : seules les balises de décor sont autorisées
  },
};

const BlocMarkdown = memo(function BlocMarkdown({ texte, curseur }: { texte: string; curseur: boolean }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={curseur ? [rehypeCurseur] : []} components={composants}>
      {texte}
    </ReactMarkdown>
  );
});

/* ------------------------------------------------------------------ */
/* Éléments spéciaux                                                    */
/* ------------------------------------------------------------------ */
const COULEURS_NOMS = ["#c9a45c", "#d07a8b", "#6fb0a4", "#9aa3e6", "#d49a64", "#b98ad8", "#8fb86a"];

function couleurPour(nom: string) {
  let h = 0;
  for (const c of nom.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `color-mix(in srgb, ${COULEURS_NOMS[h % COULEURS_NOMS.length]} 78%, var(--texte))`;
}

const composantsBulle: Components = {
  p: ({ children }) => <span>{children}</span>,
  img: () => null,
};

function Chat({ messages }: { messages: { nom: string; texte: string }[] }) {
  return (
    <div className="chat apparition" role="group" aria-label="Messages du groupe The Usual Suspects">
      <div className="chat-entete petites-caps">
        <span aria-hidden>◉</span> The Usual Suspects
      </div>
      {messages.map((m, i) => {
        const moi = /^delio$/i.test(m.nom.trim());
        return (
          <div key={i} className={`bulle ${moi ? "bulle-moi" : ""}`}>
            {!moi && (
              <span className="bulle-nom" style={{ color: couleurPour(m.nom) }}>
                {m.nom}
              </span>
            )}
            <ReactMarkdown components={composantsBulle}>{m.texte}</ReactMarkdown>
          </div>
        );
      })}
    </div>
  );
}

function Confessionnal({ nom, texte, curseur }: { nom: string; texte: string; curseur: boolean }) {
  return (
    <aside className="confessionnal apparition">
      <div className="confessionnal-entete petites-caps">
        <span className="confessionnal-point" aria-hidden />
        <span>Confessionnal —</span>
        <span className="confessionnal-nom">{nom}</span>
      </div>
      <div className="confessionnal-texte">
        <BlocMarkdown texte={texte || " "} curseur={curseur} />
      </div>
    </aside>
  );
}

/** Bandeau de décor : emplacement neutre → image en fondu, ou légende seule. */
function BandeauDecor({ legende, decor, enAttente }: { legende: string; decor: Decor | null; enAttente: boolean }) {
  const [charge, setCharge] = useState(false);
  const image = decor?.image ?? null;

  return (
    <figure className="decor apparition">
      {(enAttente || image) && (
        <div className="decor-cadre" style={image?.couleur ? { backgroundColor: image.couleur } : undefined}>
          {enAttente && !image && <div className="decor-attente" />}
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={image.description ?? legende}
              loading="lazy"
              decoding="async"
              className={charge ? "charge" : ""}
              onLoad={() => setCharge(true)}
              ref={(el) => {
                if (el?.complete && el.naturalWidth > 0) setCharge(true);
              }}
            />
          )}
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="petites-caps font-titre text-[0.85em] text-or">{legende}</span>
        {image && (
          <span className="decor-credit text-[0.62rem] text-texte-pale">
            Photo :{" "}
            <a href={image.lienAuteur} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              {image.auteur}
            </a>{" "}
            /{" "}
            <a href={image.lienPhoto} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              Unsplash
            </a>
          </span>
        )}
      </figcaption>
    </figure>
  );
}

function TitreEpisode({ segment }: { segment: Extract<Segment, { type: "titre" }> }) {
  return (
    <header className="mb-8 text-center">
      {segment.numero !== null && (
        <p className="petites-caps mb-3 font-titre text-[0.95em] text-or">Épisode {segment.numero}</p>
      )}
      <h1 className="font-titre text-[2.1em] font-semibold italic leading-[1.1] text-texte text-balance">
        {segment.titre && <>«&nbsp;{segment.titre}&nbsp;»</>}
      </h1>
      <div className="ornement mx-auto mt-5 max-w-56 text-xs" aria-hidden>
        ✦
      </div>
      {segment.ambiance && <p className="ambiance mt-4">{segment.ambiance}</p>}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Composant principal                                                  */
/* ------------------------------------------------------------------ */
interface PropsRecit {
  texte: string;
  /** Décors par ordre d'apparition. `undefined` = recherche de photo encore en cours. */
  decors: (Decor | undefined)[];
  /** Faux si aucune clé Unsplash : on n'affiche pas d'emplacement d'image. */
  imagesActives: boolean;
  enCours?: boolean;
}

/** Typographie française : espaces insécables dans les guillemets et avant : ; ! ? */
function typographier(texte: string) {
  return texte
    .replace(/«[ \t]+/g, "« ")
    .replace(/[ \t]+»/g, " »")
    .replace(/[ \t]+([;!?])/g, " $1")
    .replace(/(\S)[ \t]+:(?=\s|\*|$)/gm, "$1 :");
}

export function Recit({ texte, decors, imagesActives, enCours = false }: PropsRecit) {
  const segments = useMemo(() => decouperEnSegments(typographier(texte)), [texte]);
  const dernier = segments.length - 1;

  return (
    <article className="recit" lang="fr">
      {segments.map((s, i) => {
        const curseur = enCours && i === dernier;
        switch (s.type) {
          case "titre":
            return <TitreEpisode key={i} segment={s} />;
          case "md":
            return <BlocMarkdown key={i} texte={s.texte} curseur={curseur} />;
          case "confessionnal":
            return <Confessionnal key={i} nom={s.nom} texte={s.texte} curseur={curseur} />;
          case "chat":
            return <Chat key={i} messages={s.messages} />;
          case "decor": {
            const decor = decors[s.index];
            return (
              <BandeauDecor
                key={i}
                legende={s.legende}
                decor={decor ?? null}
                enAttente={imagesActives && decor === undefined}
              />
            );
          }
        }
      })}
      {enCours && (segments.length === 0 || segments[dernier].type === "chat" || segments[dernier].type === "decor" || segments[dernier].type === "titre") && (
        <p>
          <span className="curseur-ecriture" />
        </p>
      )}
    </article>
  );
}
