# Les Soirs de Mayfair

Un livre du soir qui s'écrit tout seul : chaque soir, un nouvel épisode (10 à 15 minutes de lecture) de la vie de **Delio Kwedi Bilog**, fondateur de **Nulle Part**, son propre club privé (un club sans adresse, aux soirées spectaculaires dans un volcan, une ruelle de Tokyo ou des igloos au Groenland, et aux membres triés sur le volet), de ses dîners privés et de son cercle, **The Usual Suspects**. L'histoire s'écrit en direct sous tes yeux, se range dans une bibliothèque, et l'épisode suivant se souvient de ce qui s'est passé.

Les épisodes sont écrits par Claude (Anthropic), à partir de la bible de l'univers (`content/bible.md`) et des règles d'écriture (`content/regles-ecriture.md`).

---

## 1. Installation

Il faut **Node.js 20.9 ou plus récent** (la version « LTS » sur [nodejs.org](https://nodejs.org) convient).

Dans un terminal, place-toi dans le dossier du projet, puis :

```bash
npm install
```

## 2. Ajouter ta clé API

1. Crée une clé sur [platform.claude.com/settings/keys](https://platform.claude.com/settings/keys) (compte Anthropic avec un peu de crédit).
2. Copie le fichier d'exemple :

   ```bash
   cp .env.example .env.local
   ```

   (Sous Windows : `copy .env.example .env.local`)
3. Ouvre `.env.local` et colle ta clé :

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

Le fichier `.env.local` n'est jamais publié (il est dans `.gitignore`). La clé reste sur ton ordinateur : elle est utilisée uniquement côté serveur, jamais dans le navigateur.

## 3. Lancer le site

```bash
npm run dev
```

Puis ouvre [http://localhost:3000](http://localhost:3000) et appuie sur **« Raconte-moi la suite »**.

Si la clé manque ou est invalide, le site ne plante pas : un message t'explique quoi faire.

### Lire sur ton téléphone (au lit)

1. L'ordinateur et le téléphone doivent être sur **le même Wi-Fi**.
2. Trouve l'adresse IP locale de l'ordinateur :
   - Mac : Réglages Système → Wi-Fi → Détails… → Adresse IP (ex. `192.168.1.24`)
   - Windows : tape `ipconfig` dans un terminal → « Adresse IPv4 »
3. Sur le téléphone, ouvre `http://192.168.1.24:3000` (avec ta propre adresse).
4. Astuce : « Partager → Sur l'écran d'accueil » (iPhone) ou « Ajouter à l'écran d'accueil » (Android) pour l'ouvrir comme une app.

Pour un site plus rapide au quotidien, utilise la version optimisée :

```bash
npm run build
npm run start
```

Si le téléphone se met en veille pendant l'écriture, pas de panique : l'épisode continue de s'écrire sur l'ordinateur et apparaît dans la bibliothèque une fois terminé.

---

## Ce que fait le site

| Page | Rôle |
|---|---|
| **Ce soir** | Le bouton « Raconte-moi la suite » et des options facultatives : type de soirée, personnages, lieu, humeur, dose de drame, longueur, ton idée, « qualité max ». |
| **Lecteur** | Lecture du soir : fond bordeaux très sombre ou sépia, taille du texte réglable (bouton **Aa**), scènes, confessionnaux, dialogues, bulles du groupe WhatsApp. Boutons « Épisode suivant », « Régénérer », « Supprimer ». |
| **Bibliothèque** | Tous les épisodes, avec recherche et filtres par personnage et par type de soirée. |
| **Univers** | La bible présentée comme un livret. |
| **Continuité** | L'aide-mémoire de l'histoire, mis à jour automatiquement après chaque épisode, modifiable à la main, réinitialisable. |

**Comment la continuité fonctionne :** après chaque épisode, un second appel produit un résumé (5 lignes) et met à jour l'état de continuité (couples, brouilles, le club, prochain dîner, cadeaux, promesses, intrigues ouvertes…). L'épisode suivant reçoit cet état et les résumés des 5 derniers épisodes.

- **Régénérer** n'est possible que sur le dernier épisode (les suivants en dépendent) ; la continuité est alors recalculée à partir de l'état d'avant.
- **Supprimer le dernier épisode** remet la continuité dans l'état d'avant cet épisode.

## Options

### Petites images de décor (facultatif)

Le modèle peut placer jusqu'à 3 petits bandeaux de décor par épisode (un hôtel, une rue, un paysage, jamais de personnes). Pour les afficher, crée une clé gratuite « Access Key » sur [unsplash.com/developers](https://unsplash.com/developers) et ajoute dans `.env.local` :

```
UNSPLASH_ACCESS_KEY=...
```

Sans cette clé, le site fonctionne normalement : seule la légende en petites capitales s'affiche (ex. « CLARIDGE'S — LONDRES »). On peut aussi masquer les images dans les réglages **Aa**.

### Ton visuel du club

Dépose ton image sous `public/bilog.jpg` : elle apparaîtra une fois, en tête de la fiche « Nulle Part, le club » de la page Univers.

### Changer de modèle

Tout est dans `src/config.ts` :

- `modeleParDefaut` : `claude-sonnet-5-5` (par défaut)
- `modeleQualiteMax` : `claude-opus-5-5` (case « Qualité max »)
- `modeleContinuite` : modèle du second appel (résumé + continuité)
- `effortHistoire` : profondeur de réflexion avant d'écrire (`low` → `max`)

On peut aussi les régler sans toucher au code, dans `.env.local` : `MODELE_HISTOIRES=…`, `MODELE_QUALITE_MAX=…`, `MODELE_CONTINUITE=…`.

Si un modèle refuse d'écrire une demande par prudence, l'API relance automatiquement la même demande sur un modèle de secours (option « fallbacks » d'Anthropic).

### Modifier l'univers

- `content/bible.md` : la bible (personnages et leurs styles, Nulle Part, dîners, lieux, interdits…). Elle sert de « system prompt » à chaque épisode.
- `content/regles-ecriture.md` : le format et le ton des épisodes.

Les changements sont pris en compte dès l'épisode suivant, sans redémarrer.

---

## Où sont mes épisodes ?

Dans le dossier `data/` (créé au premier lancement) :

```
data/continuity.md          ← l'état de continuité actuel
data/episodes/<id>.json     ← un fichier par épisode (texte, résumé, options, images…)
```

Ce sont de simples fichiers : pour sauvegarder tes épisodes, copie le dossier `data/`. Ce dossier n'est pas publié sur Git (`.gitignore`).

> Choix technique : des fichiers JSON plutôt que SQLite. C'est le plus simple et le plus fiable pour un site personnel : aucune dépendance native à compiler, et des données lisibles et faciles à sauvegarder.

## Structure du projet

```
content/            bible.md et regles-ecriture.md
src/config.ts       modèles, longueurs, listes d'options
src/lib/            serveur : stockage, prompts, appels à Claude, Unsplash, analyse du texte
src/components/     interface : lecteur, options, bibliothèque, réglages…
src/app/            pages (Ce soir, lecteur, bibliothèque, univers, continuité) et routes API
```

## Dépannage

| Message | Que faire |
|---|---|
| **Clé API manquante** | Vérifie `.env.local` (ligne `ANTHROPIC_API_KEY=…`), puis arrête (Ctrl + C) et relance `npm run dev`. |
| **Clé API refusée** | La clé est mal copiée ou a été supprimée : recrée-en une. |
| **Crédit épuisé / Quota atteint** | Recharge ton compte sur platform.claude.com, ou attends une minute. |
| **Serveurs surchargés** | Réessaie quelques minutes plus tard. |
| **Impossible de joindre le site** (sur le téléphone) | Vérifie que `npm run dev` tourne toujours et que le téléphone est sur le même Wi-Fi. |
| **La continuité n'a pas pu être mise à jour** | L'épisode est bien enregistré : bouton « Mettre à jour maintenant » dans le lecteur, ou correction à la main dans la page Continuité. |
