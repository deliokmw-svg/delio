"use client";

/**
 * Hook qui appelle /api/generer et lit le flux NDJSON au fur et à mesure.
 * Le texte est regroupé par petites rafales (≈ 60 ms) pour garder un affichage fluide.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Decor, ErreurLisible, EvenementGeneration, OptionsEpisode } from "@/lib/types";

export type Phase = "inactif" | "connexion" | "ecriture" | "continuite" | "termine" | "erreur";

export interface EtatGeneration {
  phase: Phase;
  texte: string;
  decors: (Decor | undefined)[];
  numero?: number;
  modele?: string;
  imagesActives?: boolean;
  episodeId?: string;
  tronque?: boolean;
  continuite?: { statut: "en_cours" | "ok" | "erreur"; message?: string };
  erreur?: ErreurLisible;
}

const ETAT_INITIAL: EtatGeneration = { phase: "inactif", texte: "", decors: [] };

export type DemandeGeneration = { options: OptionsEpisode } | { regenerer: string };

export function useGeneration(rappels?: { onEnregistre?: (id: string) => void; onFin?: (id?: string) => void }) {
  const [etat, setEtat] = useState<EtatGeneration>(ETAT_INITIAL);
  const enCours = useRef(false);
  const rappelsRef = useRef(rappels);
  rappelsRef.current = rappels;

  // Garde l'écran allumé pendant l'écriture (si le navigateur le permet), pour ne pas couper le flux.
  const verrouEcran = useRef<{ release: () => Promise<void> } | null>(null);
  const garderEcranAllume = async (actif: boolean) => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (actif && nav.wakeLock && !verrouEcran.current) verrouEcran.current = await nav.wakeLock.request("screen");
      if (!actif && verrouEcran.current) {
        await verrouEcran.current.release();
        verrouEcran.current = null;
      }
    } catch {
      /* non disponible (http, navigateur ancien) : sans importance */
    }
  };
  useEffect(() => () => void garderEcranAllume(false), []);

  const lancer = useCallback(async (demande: DemandeGeneration) => {
    if (enCours.current) return;
    enCours.current = true;
    setEtat({ ...ETAT_INITIAL, phase: "connexion" });
    void garderEcranAllume(true);

    let texteRecu = "";
    let tamponTexte = "";
    let minuterie: ReturnType<typeof setTimeout> | null = null;
    let episodeId: string | undefined;
    let erreurRecue = false;

    const viderTampon = () => {
      minuterie = null;
      if (!tamponTexte) return;
      const morceau = tamponTexte;
      tamponTexte = "";
      setEtat((e) => ({ ...e, phase: e.phase === "connexion" ? "ecriture" : e.phase, texte: e.texte + morceau }));
    };

    const traiter = (ev: EvenementGeneration) => {
      switch (ev.type) {
        case "debut":
          setEtat((e) => ({ ...e, phase: "ecriture", numero: ev.numero, modele: ev.modele, imagesActives: ev.images }));
          break;
        case "texte":
          texteRecu += ev.texte;
          tamponTexte += ev.texte;
          if (!minuterie) minuterie = setTimeout(viderTampon, 60);
          break;
        case "decor":
          setEtat((e) => {
            const decors = [...e.decors];
            decors[ev.index] = ev.decor;
            return { ...e, decors };
          });
          break;
        case "enregistre":
          viderTampon();
          episodeId = ev.id;
          setEtat((e) => ({ ...e, episodeId: ev.id, tronque: ev.tronque }));
          rappelsRef.current?.onEnregistre?.(ev.id);
          break;
        case "continuite":
          setEtat((e) => ({
            ...e,
            phase: ev.statut === "en_cours" ? "continuite" : e.phase,
            continuite: { statut: ev.statut, message: ev.message },
          }));
          break;
        case "fin":
          viderTampon();
          setEtat((e) => ({ ...e, phase: "termine" }));
          break;
        case "erreur":
          erreurRecue = true;
          viderTampon();
          setEtat((e) => ({ ...e, phase: "erreur", erreur: { code: ev.code, titre: ev.titre, message: ev.message } }));
          break;
      }
    };

    try {
      const reponse = await fetch("/api/generer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(demande),
      });

      if (!reponse.ok || !reponse.body) {
        const corps = (await reponse.json().catch(() => null)) as ErreurLisible | null;
        throw Object.assign(new Error("http"), {
          lisible: corps ?? {
            code: `http_${reponse.status}`,
            titre: "Le serveur a répondu par une erreur",
            message: `Code ${reponse.status}. Regarde le terminal où tourne npm run dev pour plus de détails.`,
          },
        });
      }

      // Lecture ligne par ligne du flux NDJSON.
      const lecteur = reponse.body.getReader();
      const decodeur = new TextDecoder();
      let reste = "";
      for (;;) {
        const { value, done } = await lecteur.read();
        if (done) break;
        reste += decodeur.decode(value, { stream: true });
        const lignes = reste.split("\n");
        reste = lignes.pop() ?? "";
        for (const ligne of lignes) {
          if (!ligne.trim()) continue;
          try {
            traiter(JSON.parse(ligne) as EvenementGeneration);
          } catch {
            /* ligne illisible : ignorée */
          }
        }
      }
      if (reste.trim()) {
        try {
          traiter(JSON.parse(reste) as EvenementGeneration);
        } catch {
          /* ignorée */
        }
      }
      viderTampon();

      // Le flux s'est arrêté sans « fin » ni « erreur » : connexion interrompue.
      setEtat((e) => {
        if (e.phase === "termine" || e.phase === "erreur") return e;
        if (episodeId) return { ...e, phase: "termine" };
        return {
          ...e,
          phase: "erreur",
          erreur: {
            code: "coupure",
            titre: "La connexion a été interrompue",
            message:
              "L'épisode continue peut-être de s'écrire sur l'ordinateur : il apparaîtra dans la bibliothèque d'ici quelques minutes.",
          },
        };
      });
    } catch (err) {
      viderTampon();
      const lisible = (err as { lisible?: ErreurLisible }).lisible;
      setEtat((e) => ({
        ...e,
        phase: "erreur",
        erreur:
          lisible ??
          (texteRecu
            ? {
                code: "coupure",
                titre: "La connexion a été coupée pendant l'écriture",
                message:
                  "Pas de panique : l'épisode continue de s'écrire sur l'ordinateur et apparaîtra dans la bibliothèque une fois terminé.",
              }
            : {
                code: "serveur_injoignable",
                titre: "Impossible de joindre le site",
                message:
                  "Vérifie que npm run dev tourne toujours sur l'ordinateur et que ton téléphone est sur le même Wi-Fi.",
              }),
      }));
    } finally {
      if (minuterie) clearTimeout(minuterie);
      enCours.current = false;
      void garderEcranAllume(false);
      if (!erreurRecue) rappelsRef.current?.onFin?.(episodeId);
    }
  }, []);

  const reinitialiser = useCallback(() => setEtat(ETAT_INITIAL), []);

  /** Relance le second appel (résumé + continuité) si celui-ci a échoué. */
  const reessayerContinuite = useCallback(async (id: string) => {
    setEtat((e) => ({ ...e, phase: "continuite", continuite: { statut: "en_cours" } }));
    try {
      const reponse = await fetch(`/api/episodes/${id}/continuite`, { method: "POST" });
      const corps = (await reponse.json().catch(() => null)) as (ErreurLisible & { ok?: boolean }) | null;
      if (!reponse.ok || !corps?.ok) {
        const message = corps ? `${corps.titre} : ${corps.message}` : `Erreur ${reponse.status}`;
        setEtat((e) => ({ ...e, phase: "termine", continuite: { statut: "erreur", message } }));
        return;
      }
      setEtat((e) => ({ ...e, phase: "termine", continuite: { statut: "ok" } }));
    } catch {
      setEtat((e) => ({
        ...e,
        phase: "termine",
        continuite: { statut: "erreur", message: "Impossible de joindre le site. Vérifie que npm run dev tourne toujours." },
      }));
    }
  }, []);

  return { etat, lancer, reinitialiser, reessayerContinuite };
}
