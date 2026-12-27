/**
 * Univers : la bible présentée comme un livret (lecture seule), générée depuis content/bible.md.
 */
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { sectionsBible, visuelBilogExiste } from "@/lib/contenu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Univers · Les Soirs de Mayfair" };

/** Titres courts pour le sommaire. */
const SOMMAIRE: Record<string, string> = {
  B1: "Le concept",
  B2: "Delio",
  B3: "La famille",
  B4: "L'art chez les Bilog",
  "B4 bis": "Les affaires de ses parents",
  B5: "Les dîners privés",
  B6: "The Usual Suspects",
  "B6 bis": "L'émission",
  "B6 ter": "Les hauts et les bas",
  B7: "Les histoires d'amour",
  B8: "Fêtes, voyages, cadeaux",
  B9: "Les lieux",
  B10: "Le calendrier mondain",
  B11: "Ce qui est interdit",
  B12: "Le point de départ",
};

function texteDe(noeud: unknown): string {
  const n = noeud as { type?: string; value?: string; children?: unknown[] };
  if (n?.type === "text") return n.value ?? "";
  return (n?.children ?? []).map(texteDe).join("");
}

const composants: Components = {
  // Un paragraphe qui commence par « **Nom, 21 ans, …** » devient une fiche personnage.
  p({ node, children }) {
    const premier = node?.children?.[0] as { type?: string; tagName?: string } | undefined;
    const gras = premier?.type === "element" && premier.tagName === "strong" ? texteDe(premier) : "";
    if (/,\s*\d{2}\s*ans/.test(gras)) {
      return (
        <div className="my-5 rounded-2xl border border-bordure bg-fond-2/70 p-4 shadow-[inset_3px_0_0_var(--or)]">
          <p className="m-0">{children}</p>
        </div>
      );
    }
    return <p className="mb-4">{children}</p>;
  },
  strong: ({ children }) => <strong className="font-semibold text-texte">{children}</strong>,
  ul: ({ children }) => <ul className="mb-4 list-none space-y-1.5 pl-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 list-decimal space-y-1.5 pl-6">{children}</ol>,
  li: ({ children }) => (
    <li className="relative pl-5 before:absolute before:left-0 before:text-or before:content-['—']">{children}</li>
  ),
  em: ({ children }) => <em className="text-texte-doux">{children}</em>,
};

export default function PageUnivers() {
  const sections = sectionsBible();
  const visuel = visuelBilogExiste();

  return (
    <div className="apparition">
      <header className="mb-10 text-center">
        <p className="petites-caps font-titre text-or">Le livret</p>
        <h1 className="mt-1 font-titre text-4xl font-medium italic sm:text-5xl">L&apos;univers de Delio</h1>
        <div className="ornement mx-auto mt-6 max-w-60 text-xs" aria-hidden>
          ✦
        </div>
      </header>

      {/* Sommaire */}
      <nav aria-label="Sommaire" className="mx-auto mb-12 max-w-md rounded-2xl border border-bordure p-5">
        <p className="petites-caps mb-3 text-center font-titre text-or">Sommaire</p>
        <ol className="space-y-1.5">
          {sections.map((s) => (
            <li key={s.ancre}>
              <a href={`#${s.ancre}`} className="flex items-baseline gap-3 text-texte-doux hover:text-or">
                <span className="petites-caps w-12 shrink-0 font-titre text-sm text-texte-pale">{s.code}</span>
                <span className="font-titre text-lg italic">{SOMMAIRE[s.code] ?? s.titre}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="livret mx-auto max-w-[36em]">
        {sections.map((s) => (
          <section key={s.ancre} id={s.ancre} className="mb-16 scroll-mt-6">
            <p className="petites-caps text-center font-titre text-sm text-or">{s.code}</p>
            <h2 className="mb-6 mt-1 text-center font-titre text-3xl font-medium italic leading-tight text-texte text-balance">
              {s.titre}
            </h2>

            {s.code === "B4" && visuel && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/bilog.jpg"
                alt="La Galerie Bilog"
                className="mx-auto mb-8 max-h-[420px] w-auto rounded-2xl shadow-2xl shadow-black/40"
              />
            )}

            <ReactMarkdown remarkPlugins={[remarkGfm]} components={composants}>
              {s.contenu}
            </ReactMarkdown>
          </section>
        ))}
      </div>
    </div>
  );
}
