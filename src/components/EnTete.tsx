"use client";

/**
 * En-tête du site : nom, navigation et bouton de réglages.
 * Sur téléphone, la navigation tient sur une ligne qui défile horizontalement.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoutonReglages } from "./Reglages";

const LIENS = [
  { href: "/", label: "Ce soir" },
  { href: "/bibliotheque", label: "Bibliothèque" },
  { href: "/univers", label: "Univers" },
  { href: "/continuite", label: "Continuité" },
];

export function EnTete() {
  const chemin = usePathname();
  const actif = (href: string) =>
    href === "/" ? chemin === "/" : chemin.startsWith(href) || (href === "/bibliotheque" && chemin.startsWith("/lecteur"));

  return (
    <header className="mx-auto w-full max-w-3xl px-5 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="group leading-none">
          <span className="petites-caps block font-titre text-[0.7rem] text-or">The Usual Suspects présente</span>
          <span className="font-titre text-2xl font-semibold italic tracking-wide text-texte transition-colors group-hover:text-or-pale">
            Les Soirs de Mayfair
          </span>
        </Link>
        <BoutonReglages />
      </div>

      <nav className="-mx-5 mt-4 overflow-x-auto px-5 [scrollbar-width:none]" aria-label="Navigation principale">
        <ul className="flex min-w-max gap-1 border-b border-bordure">
          {LIENS.map((lien) => (
            <li key={lien.href}>
              <Link
                href={lien.href}
                aria-current={actif(lien.href) ? "page" : undefined}
                className="petites-caps -mb-px block border-b-2 border-transparent px-3 py-2.5 font-titre text-[0.95rem] text-texte-doux transition-colors hover:text-texte aria-[current=page]:border-or aria-[current=page]:text-or"
              >
                {lien.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
