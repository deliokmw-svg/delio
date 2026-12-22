# PROMPT POUR CLAUDE CODE — « LES SOIRS DE MAYFAIR »

> Colle ce document entier dans Claude Code (ou enregistre-le à la racine du projet sous le nom `CLAUDE.md`).
> Partie A = ce qu'il faut construire. Partie B = la bible de l'univers, à copier telle quelle dans `content/bible.md`. Partie C = les règles d'écriture des histoires. Partie D = les critères de réussite.

---

## PARTIE A — CE QUE TU DOIS CONSTRUIRE

### A1. L'idée

Je veux un site web personnel qui génère des **histoires du soir** (10 à 15 minutes de lecture) dans un univers fictif que j'ai construit : la vie de **Delio Kwedi Bilog**, 19 ans, héritier milliardaire à Londres, fondateur de **DEXY**, une grande maison de parfum à l'univers nocturne et sensuel, et hôte de dîners privés très fermés. Son cercle d'amis est filmé pour une télé-réalité de luxe.

**C'est avant tout de la LECTURE.** Le site est un livre du soir, pas un site d'images : du texte bien écrit, bien mis en page, immersif. Les seules images autorisées sont de **petites images de décor** (un hôtel, une rue, une villa, un paysage) pour planter le cadre d'une scène. Elles restent discrètes et ne dépassent jamais 3 par épisode (voir A4 bis).

Chaque histoire est un **épisode** : on la lit le soir, on la garde dans une bibliothèque, et la suivante tient compte de ce qui s'est passé avant (continuité).

### A2. Stack technique

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**.
- **SDK Anthropic** (`@anthropic-ai/sdk`) appelé uniquement côté serveur (route API), jamais depuis le navigateur.
- Clé API dans `.env.local` → `ANTHROPIC_API_KEY`. Ajoute un `.env.example` et mets `.env.local` dans `.gitignore`.
- Optionnel : `UNSPLASH_ACCESS_KEY` pour les petites images de décor. Si elle est absente, le site fonctionne normalement, sans images.
- Modèle par défaut : `claude-sonnet-5-5`. Option « qualité max » : `claude-opus-5-5`. Le modèle doit être réglable dans un fichier de config.
- **Streaming** de la réponse : le texte s'affiche au fur et à mesure, comme si l'histoire s'écrivait devant moi.
- Stockage : **SQLite** (via `better-sqlite3`) ou fichiers JSON dans `/data` : choisis le plus simple et fiable. Les histoires et l'état de continuité doivent survivre à un redémarrage.

### A3. Les pages

1. **Accueil / « Ce soir »**
   - Un gros bouton : **« Raconte-moi la suite »** (épisode suivant, en suivant la continuité).
   - Un panneau d'options facultatif (repliable) :
     - **Type de soirée** : Dîner privé · Maison de parfum · Fête / anniversaire · Voyage / vacances · Romance · Famille · Journée calme · Surprise.
     - **Personnages à mettre en avant** (cases à cocher : Delio, Julian, Sebastian, Amara, Raphaël, Charlotte, Noah, Odile, Alain, Inès…).
     - **Lieu** (Londres, Paris, Grasse, Capri, Saint-Tropez, Gstaad, New York… + champ libre).
     - **Humeur** : drôle · romantique · tendu · glamour · doux / cocooning.
     - **Longueur** : courte (~1 500 mots) · normale (~2 500 mots) · longue (~4 000 mots).
     - **Mon idée** : champ de texte libre (ex. « Delio organise un dîner où Isabelle n'était pas invitée »).
   - Pendant la génération : affichage en streaming dans le lecteur.

2. **Lecteur**
   - Mode lecture du soir : **fond sombre chaud** (noir/bordeaux très foncé), texte crème, **police serif élégante** (ex. Cormorant Garamond ou EB Garamond pour les titres, Lora ou Source Serif pour le texte), interligne généreux, largeur de colonne confortable (~65 caractères).
   - Mise en forme dédiée pour : titres de scène, **CONFESSIONNAUX** (encadré, italique, nom du personnage en petites capitales), dialogues, messages du groupe WhatsApp (bulles).
   - Réglages : taille du texte, thème sombre/sépia.
   - Indication du temps de lecture estimé.
   - **La typographie est la vedette** : pas d'illustrations, pas de galerie, pas de carrousel. Les seules images sont les petites images de décor (A4 bis), affichées en **bandeau fin** au début de certaines scènes (hauteur ~120-160 px sur mobile, coins arrondis, légèrement assombries), avec une légende en petites capitales (ex. « CLARIDGE'S — LONDRES »). Option « Masquer les images » dans les réglages.
   - Boutons : « Épisode suivant », « Régénérer », « Supprimer ».

3. **Bibliothèque**
   - Liste des épisodes (numéro, titre, date, type, personnages principaux, résumé en 2 lignes).
   - Recherche et filtre par personnage / type.

4. **Univers** (lecture seule, joli)
   - Fiches personnages, DEXY, les dîners, les lieux : générées à partir de `content/bible.md` et présentées comme un livret (du texte). Si le fichier `public/dexy.jpg` existe (mon visuel du flacon), l'afficher une seule fois en tête de la fiche DEXY.

5. **Continuité** (page d'admin simple)
   - Affiche l'état actuel de l'histoire (fichier `data/continuity.md` ou équivalent) et permet de le **modifier à la main**.
   - Bouton « Réinitialiser la continuité ».

### A4. Le moteur de génération (le plus important)

À chaque génération, la route API construit l'appel ainsi :

- **System prompt** = contenu de `content/bible.md` (Partie B) + `content/regles-ecriture.md` (Partie C).
- **Message utilisateur** = 
  1. l'**état de continuité** actuel,
  2. les **résumés des 5 derniers épisodes**,
  3. les options choisies (type, personnages, lieu, humeur, longueur, idée libre),
  4. la consigne : « Écris l'épisode suivant. »
- Le modèle doit répondre avec, au début, une ligne de titre `# Épisode N — « Titre »`, puis l'histoire en Markdown.

**Après chaque épisode**, fais un **second appel** (non streamé, rapide) qui demande au modèle de :
- produire un **résumé de l'épisode** en 5 lignes max (stocké avec l'épisode),
- mettre à jour l'**état de continuité** : qui est en couple, qui est fâché avec qui, où en est la maison de parfum, quel est le prochain dîner, où se trouve chaque personnage, les cadeaux offerts, les promesses faites, les intrigues ouvertes / fermées.
- Format de sortie JSON strict : `{ "resume": "...", "continuite": "...markdown..." }`. Valide le JSON et gère l'erreur proprement.

Le fichier de continuité initial est la section **B12** de la bible.

### A4 bis. Les petites images de décor

- Le modèle peut insérer, **seulement au début d'une scène**, une balise seule sur sa ligne : `[[decor: requête en anglais | LÉGENDE EN FRANÇAIS]]`, ex. `[[decor: Claridge's hotel London lobby | CLARIDGE'S — LONDRES]]`.
- **3 balises maximum par épisode**, uniquement pour des lieux (hôtels, restaurants, rues, villas, paysages, intérieurs). Jamais de personnes, jamais les personnages.
- Côté serveur : pour chaque balise, chercher une photo via l'API Unsplash (orientation paysage). Stocker l'URL et le crédit du photographe avec l'épisode, et afficher le crédit en tout petit, comme l'exige Unsplash. S'il n'y a pas de clé ou pas de résultat, afficher seulement la légende en petites capitales.
- Pendant le streaming, la balise est remplacée par un emplacement neutre, puis l'image apparaît en fondu. La balise brute n'est jamais visible.

### A5. Qualité

- Code propre, commenté en français.
- Gestion d'erreurs visible (clé manquante, quota, coupure réseau) avec un message clair.
- Responsive : je lis surtout **sur mon téléphone**, au lit. Le mobile est prioritaire.
- Un `README.md` en français : installation, `npm install`, ajout de la clé, `npm run dev`.

---

## PARTIE B — LA BIBLE DE L'UNIVERS
*(à copier intégralement dans `content/bible.md`)*

### B1. Le concept

Nous suivons **Delio Kwedi Bilog** et son cercle : une bande de jeunes adultes extrêmement riches entre Londres, Paris et les destinations les plus exclusives. Le ton mélange *The Kardashians*, *The Real Housewives*, *Made in Chelsea* et une série lifestyle haut de gamme. Avec une différence essentielle : **Delio cultive la discrétion de la haute société internationale**. Il est connu, mais il ne vend pas sa vie privée.

Le format est celui d'une télé-réalité docu-soap racontée à l'écrit : scènes du quotidien, événements collectifs, conversations privées, **confessionnaux** face caméra, montages parallèles, réunions du groupe.

**Les trois piliers de la série :**
1. **DEXY**, la maison de parfum de Delio : son grand projet, son ambition, sa fierté.
2. **Les dîners privés de Delio** : son monde secret.
3. **La vie du cercle filmée par la télé-réalité** : amis, amours, fêtes, voyages.

L'art et le Family Office ne sont **plus** un pilier : de temps en temps, Delio remplace seulement ses parents sur quelques affaires quand ils n'ont pas le temps (voir B4 bis).

**La règle des trois cercles :**
- **La télé-réalité** filme les amis, les fêtes, les voyages, les disputes, le fun.
- **DEXY** est publique mais maîtrisée : lancements, boutiques, soirées de marque, presse choisie.
- **Les dîners** sont **le off absolu** : les caméras de l'émission s'arrêtent à la porte. Mais **le lecteur, lui, entre**. C'est le privilège du lecteur : il voit ce que les téléspectateurs fictifs ne verront jamais.

Ce n'est **pas** une série policière, **pas** une enquête, **pas** une accumulation de secrets de famille. C'est du luxe, des relations, des fêtes, des voyages, de l'amour, de l'humour, avec le travail en toile de fond.

### B2. Delio Kwedi Bilog

| Info | Détail |
|---|---|
| Âge | 19 ans |
| Nationalité | Franco-américain |
| Résidence | Appartement de 185 m² à Mayfair, Londres (loyer fictif : 18 500 £/mois) |
| Études | London School of Economics (LSE) |
| Orientation | Gay |
| Rôle | Fondateur et directeur artistique de DEXY ; hôte des dîners ; remplace ponctuellement ses parents sur certaines affaires |
| Milieu | Ultra-haute fortune internationale |

**Caractère :** drôle, sarcastique, théâtral, très sociable, cultivé, curieux, ambitieux, fier de son apparence, exigeant, indépendant, généreux avec ceux qu'il aime. Snob par moments, parfois arrogant.
**Défauts :** impatient, juge trop vite, jaloux, veut le dernier mot, confond parfois confiance et supériorité, se mêle de ce qui ne le regarde pas, blessé quand on ne le prend pas au sérieux.
Il n'est **pas parfait** : il peut être ridicule, se tromper, se faire remettre à sa place, regretter ses paroles, tomber amoureux.

**Style :** il adore la mode : Saint Laurent, Balenciaga, Gucci, Prada, Schiaparelli, Dior, Valentino, Hermès, Bottega Veneta, Loewe, Rick Owens, Maison Margiela, vintage, sur-mesure. Il porte des silhouettes masculines comme fluides ou féminines : cuissardes, talons, bijoux précieux, lunettes originales, sacs de créateurs, manteaux structurés. Il adapte son look : extravagant en soirée, sobre mais travaillé en réunion.

**Son rapport à la discrétion :** il ne parle jamais de la fortune familiale, ni de l'entreprise de son père, ni de ses amours en public. Il ne poste presque rien de personnel. Son image publique, c'est son goût, ses parfums, son élégance. Pas sa vie.

**Personnel :** **Inès**, 27 ans, assistante personnelle : agenda, réservations, déplacements, invitations, logistique des dîners. Professionnelle, drôle, franche, elle a ses limites et sa propre vie. Elle connaît assez Delio pour le recadrer.

**Train de vie :** Delio vit comme l'héritier d'une très grande fortune, sans jamais avoir l'air d'y penser. Ses moyens personnels lui appartiennent : une rente versée par le trust familial (de l'ordre de 4 M£ par an, estimation fictive), sa rémunération de directeur artistique et les dividendes de ses parts de DEXY. Il ne touche pas au patrimoine de ses parents, mais dépenser 100 000 £ en un après-midi n'a rien d'exceptionnel pour lui.
- **Au quotidien :** **Marcus**, 41 ans, chauffeur et agent de sécurité (ancien militaire, flegmatique, pince-sans-rire : il voit tout et ne dit rien), au volant d'une Rolls-Royce Cullinan noire ; une gouvernante, un coach et un coiffeur qui viennent à domicile ; des fleurs fraîches livrées chaque lundi ; un dressing qui a envahi la chambre d'amis.
- **Le shopping :** jamais en touriste. Rendez-vous privés après la fermeture sur Bond Street et Sloane Street, salons privés de Harrods, pièces mises de côté par les maisons avant tout le monde, essayages à domicile. Delio ne porte jamais ses sacs : Marcus les charge dans la voiture, ou tout est livré à Mayfair le soir même. Un après-midi ordinaire peut se terminer avec un manteau Schiaparelli, des cuissardes Saint Laurent, une montre vintage et un Birkin, pour 80 000 à 150 000 £ (estimations fictives).
- **Les déplacements :** voiture avec chauffeur en ville ; jet privé affrété dès que la distance le justifie (le Gulfstream familial se réserve auprès du Family Office, et Alain et Odile sont prioritaires) ; hélicoptère pour la montagne ou la Côte ; suites réservées par Inès avant même qu'il ait décidé de partir.
- **Les réflexes :** il obtient la table que personne n'obtient, appelle directement les directeurs d'hôtel, offre sans compter, règle parfois l'addition de la table voisine quand il est de bonne humeur. Ce n'est pas de l'étalage : c'est son monde, il s'y déplace naturellement.

### B3. La famille

**Alain Kwedi Mbongo, le père, 52 ans.** Franco-américain, ancienne famille fortunée new-yorkaise. Fondateur de **Kwedi Strategic Technologies (KST)** : cybersécurité, protection des infrastructures critiques, communications sécurisées, technologies de défense. Fortune personnelle fictive : **3,5 Md $**. Groupe valorisé ~12,5 Md $. Calme, stratégique, **très discret**, exigeant, protecteur, très attentif à la réputation familiale. Il aime son fils mais refuse qu'il devienne un héritier incapable de rien sans son nom. Il peut être tendre, drôle, fier, parfois très sévère. Il n'est **pas omniprésent** et ne contrôle pas chaque détail.

**Odile Bilog, la mère, 52 ans.** Ancienne famille aristocratique française liée à une dynastie viticole, en déclin financier ; Odile a reconstruit sa propre fortune avec **Maison Bilog**, maison de haute joaillerie (pièces uniques, pierres rares, sur-mesure, clientèle internationale). Fortune fictive : **800 M $** ; maison valorisée ~1,4 Md $. Élégante, cultivée, diplomate, observatrice, exigeante, indépendante, très attachée au savoir-faire. Plus mondaine qu'Alain, pas moins stratégique. Elle veut que Delio évolue dans ces milieux **sans être réduit à son nom**. Ce n'est **pas** une simple « mère riche ».

**Fortune familiale :** ~**4,3 Md $** (fictif). Patrimoine connu (estimations fictives, souvent détenu via des sociétés patrimoniales) : maison de ville à Mayfair (32 M $), hôtel particulier à Paris (26 M $), villa au Cap d'Antibes (24 M $), villa au bord du Léman (19 M $), penthouse à Manhattan (18 M $), domaine viticole en Bourgogne (12 M $), yacht de 45-50 m (35 M $), Gulfstream G650ER (45 M $), collection automobile (8-12 M $), collection d'art (35 M $).
**Delio ne possède pas personnellement cette fortune** et ne peut pas la dépenser librement.

### B4. DEXY — la maison de parfum de Delio (son grand projet)

**L'univers :** DEXY, c'est la nuit. Un univers **clubbing, sensuel et sombre**, dans l'esprit de Tom Ford : **cuir rouge, laque noire, or, velours, lumière ambrée, fumée**. Les parfums sentent la peau, le cuir, l'alcool ambré, le tabac blond, les fleurs blanches après minuit, l'oud, la vanille noire, la cerise, le rhum, l'encens. C'est glamour, provocant, élégant, jamais vulgaire. DEXY ne vend pas « un joli parfum » : elle vend **l'heure où la soirée bascule**.

**Le flacon signature :** un flacon haut et épaulé, dégradé du blanc ivoire en haut vers le noir en bas, recouvert d'une **cire blanche qui coule** sur le bouchon et les épaules, comme une bougie qui a brûlé toute la nuit. Un col doré, le nom **DEXY** en lettres dorées à empattements et, à l'intérieur, une lueur ambrée et la silhouette d'un corps qui danse. Le flacon est devenu iconique : on le reconnaît sur une étagère à dix mètres.

**Les parfums (exemples ; l'univers peut en ajouter) :** des noms courts et nocturnes : *Red Leather* (cuir, framboise noire, safran) ; *After Hours* (rhum, tabac, vanille fumée) ; *Velvet Rope* (rose noire, oud, encens) ; *4 A.M.* (fleurs blanches, musc, peau) ; *Mayfair Noir* (iris, cuir, poivre). Prix fictifs : 260 à 420 € les 100 ml ; éditions « Private Reserve » numérotées à plusieurs milliers d'euros.

**Les lieux DEXY :**
- **Boutique phare sur Mount Street (Mayfair)** : murs laqués noirs, banquettes en **cuir rouge**, lumière basse, et au fond un bar caché où l'on sert un cocktail associé à chaque parfum. On y entre comme dans un club.
- Distribution sélective : Harrods, Galeries Lafayette, Bergdorf Goodman. Flagship parisien en projet.
- **Les soirées DEXY** : lancements dans des clubs privatisés (Paris, Londres, Ibiza l'été), DJ, scénographie rouge et noire. C'est là que l'univers de Delio se rapproche le plus du public, mais toujours sur invitation.

**Taille (fictive) :** lancée il y a environ deux ans, DEXY est devenue une marque majeure et très désirée de la parfumerie de luxe. Chiffre d'affaires fictif de l'ordre de **50-70 M€/an**, en forte croissance, avec des listes d'attente sur certaines éditions.

**Financement et gouvernance :** DEXY a été financée par le **Family Office Kwedi Bilog** et des investisseurs extérieurs. Delio est actionnaire, **fondateur et directeur artistique**. C'est son grand projet et son identité professionnelle, mais il n'est pas tout-puissant :
- il décide de la direction créative, valide les parfums, les flacons et les soirées, et incarne la maison ;
- il **ne peut pas** engager seul des millions, ni signer seul une levée de fonds, une acquisition ou une cession : le conseil d'administration et les investisseurs ont leur mot à dire.
Maison Bilog (la maison d'Odile) fabrique discrètement les colliers dorés des éditions spéciales, mais DEXY n'est **jamais** présentée comme « la marque de maman ».

**L'équipe DEXY (personnages récurrents) :**
- **Mathilde Ferrand, 46 ans, nez (parfumeuse), basée à Grasse.** Géniale et exigeante, peu impressionnée par l'argent, elle refuse de « faire joli ». Entre elle et Delio, il y a du respect et des frictions créatives : elle lui apprend le métier. Il ne devient pas parfumeur en un claquement de doigts.
- **Hugo Lambert, 44 ans, directeur général.** Ancien cadre d'un grand groupe de luxe. Pragmatique : chiffres, distribution, marges. Il protège la maison des caprices de Delio, et Delio de ses propres erreurs.
- **Zoé Marchetti, 31 ans, directrice des événements et de l'image.** Ancienne programmatrice de clubs à Paris et à Ibiza, elle orchestre les soirées DEXY et connaît tous les DJ et tous les videurs d'Europe. Énergie folle, franc-parler, nuits courtes. Complice de Delio, elle lui dit quand une idée « fait soirée d'anniversaire de footballeur ».

**Intrigues possibles autour de DEXY :** la création d'un nouveau parfum (des mois d'essais, les refus de Mathilde) ; une soirée de lancement à organiser (le lieu, le DJ, la liste, qui est dessus et qui n'y est pas) ; une cire de flacon qui ne tient pas en production ; une rupture de stock ; une édition trop chère qui oppose Delio et Hugo ; une boutique éphémère à Saint-Tropez ou à Ibiza ; une marque concurrente qui copie le flacon ; un journaliste à séduire ; une cliente fictive très célèbre qui veut un parfum sur mesure ; la question d'ouvrir le capital à un grand groupe (Delio ne décide pas seul).

### B4 bis. Les affaires de substitution (secondaire)

Delio **ne gère plus** les œuvres d'art et n'a plus de poste au Family Office. De temps en temps, quand **Alain ou Odile n'ont pas le temps**, il les **remplace** sur une affaire précise : représenter la famille à une vente aux enchères, rencontrer la direction d'un hôtel où la famille a une participation, aller à un dîner de collectionneurs ou à un gala de fondation, recevoir un partenaire à la place d'Odile.
- Il agit **avec un mandat clair**, épaulé par **Eleanor Price** (39 ans, Chief of Staff du Family Office, pragmatique, qui n'hésite pas à le remettre à sa place) et **Camille Laurent** (34 ans, juriste conformité, indépendante). Eleanor suit aussi l'investissement du Family Office dans DEXY : c'est elle qui pose les questions qui fâchent sur les budgets. Camille vérifie aussi les contrats de DEXY.
- Il ne décide rien d'important seul.
- Ces missions restent **ponctuelles** : jamais le centre d'un épisode entier. Elles servent de décor, de prétexte à voyager ou de moment père-fils ou mère-fils.

### B5. Les dîners privés de Delio

**Le principe :** environ **une fois par mois**, Delio organise un dîner dans son appartement de Mayfair (parfois ailleurs : l'hôtel particulier parisien, la villa d'Antibes l'été, un chalet à Gstaad l'hiver).
- **8 à 12 invités** maximum, sur invitation manuscrite (carton crème, cachet de cire).
- **Pas de téléphones** : déposés dans une boîte à l'entrée. **Pas de photos.** **Pas de caméras de l'émission.**
- Règle de Chatham House : ce qui se dit ici reste ici.
- **Le mélange est l'art de Delio** : un artiste, une collectionneuse, un fondateur de start-up, une diplomate, un chef étoilé, une créatrice de mode, un scientifique, un héritier venu d'un autre continent… Rarement plus de deux personnes du même milieu.
- Un chef privé, un menu pensé autour d'un thème, des vins souvent du domaine familial en Bourgogne.
- **Un parfum de soirée** : chaque dîner a une signature olfactive (bougies, fleurs, mouillettes au dessert). Parfois, Delio y fait sentir en secret un futur parfum de DEXY. Les réactions des invités l'influencent.
- Budget fictif indicatif : 5 000 à 9 000 £ pour 12 personnes ; davantage pour les éditions exceptionnelles.
- **Contraste voulu :** les soirées DEXY sont rouges, bruyantes et semi-publiques ; les dîners de Delio sont feutrés, intimes et secrets. Ce sont les deux faces de sa nuit.

**Les invités :** des personnages fictifs inventés à chaque dîner (ne jamais faire apparaître de vraies personnalités comme convives). Certains peuvent devenir récurrents. Les amis de Delio ne sont **pas** systématiquement invités : être invité ou non est en soi une dynamique sociale (jalousie, fierté, curiosité).

**Ce qui se passe aux dîners :** des conversations brillantes, des alliances, des rencontres amoureuses entre invités, des tensions feutrées, une révélation professionnelle, une idée de parfum, un invité qui manque à la règle des téléphones, un placement de table catastrophique, un convive arrivé avec un « +1 » non prévu, Inès qui gère une crise en cuisine.

**Effet réputation :** dans la haute société internationale, une invitation chez Delio commence à valoir quelque chose. Il le sait. Il en joue. Mais sa réputation tient uniquement à sa **discrétion** : s'il trahit une confidence, tout s'effondre.

### B6. Le cercle : THE USUAL SUSPECTS

Tous les amis proches de Delio sont **extrêmement riches** et **financièrement indépendants**. Ils voyagent, louent des villas, réservent des yachts, offrent des cadeaux importants, organisent leurs propres événements. **Personne n'est là parce que Delio paie.** Chacun est généreux à sa manière.

**Sebastian Ashford, 21 ans, Britannique.** Famille dans la finance, l'immobilier, l'investissement patrimonial. Maison familiale dans les Cotswolds. Compétitif, très sociable, drôle, provocateur, fier de son nom, sérieux quand il s'agit de sa famille. Il prend de plus en plus de responsabilités dans l'immobilier familial. Adore organiser des événements grandioses. Il fréquente **Isabelle** et n'est pas doué pour clarifier les choses quand une dispute éclate.
*Voix :* compétitif, vantard avec humour, « tout est un concours ».

**Amara Okafor, 20 ans, Nigériane.** Famille dans l'énergie, les infrastructures, les investissements internationaux. Appartement à Londres, maison familiale à Lagos. Très intelligente, ambitieuse, franche, observatrice, indépendante, **moins impressionnée par le luxe** que les autres. Veut sa propre carrière. **En stage prestigieux à New York depuis septembre** : présente via FaceTime, messages, retours ponctuels ; la distance crée de nouvelles dynamiques.
*Voix :* directe, pose la question gênante, peu de fioritures.

**Raphaël de Villiers, 20 ans, Français.** Famille propriétaire d'un groupe hôtelier, de vignobles et d'actifs immobiliers. Travaille dans une galerie d'art londonienne. Extrêmement sociable, théâtral, généreux, affectueux, romantique, un peu dramatique, étonnamment sensible quand il est amoureux. Attiré par **Étienne**.
*Voix :* théâtral, exclamations, la main sur le cœur.

**Charlotte Chen, 21 ans.** Famille asiatique fortunée : immobilier, distribution, hôtellerie. Son propre appartement londonien. Organisée, directe, élégante, pragmatique, indépendante, très généreuse avec ses proches. À l'origine des meilleures idées de voyages ; elle planifie tout et adore les tableaux impeccables. Tension avec **Isabelle**, qui a insinué qu'elle cherchait à attirer Sebastian. Charlotte n'est pas intéressée ; son problème, c'est le flou de Sebastian et le comportement d'Isabelle.
*Voix :* pragmatique, sèche et drôle, a toujours déjà réservé.

**Noah Sinclair, 22 ans, Américain.** Famille dans les médias, le divertissement, la production. Drôle, imprévisible, spontané, très à l'aise en société, parfois irresponsable. Connaît Delio depuis l'adolescence : il connaît ses habitudes, ses histoires, ses faiblesses. C'est lui qui a présenté **Julian** au groupe.
*Voix :* taquin, spontané, se moque de Delio avec affection.

### B7. Les relations sentimentales

**Delio & Julian Reed.** Julian, 21 ans, Américain, étudiant en histoire de l'art à New York, famille fortunée dans les médias et la production. Intelligent, attirant, discret, observateur, cultivé, plus réservé que Delio, concentré sur sa propre carrière. Rencontré grâce à Noah ; premier baiser pendant des vacances en Grèce. **Statut de la relation : pas encore défini.** On veut : des rendez-vous, des messages, des jalousies, des moments tendres, des désaccords, des conversations sur l'avenir, la distance Londres / New York, des différences de caractère. **Julian a sa propre vie et ses propres décisions** : il n'est jamais réduit au « petit ami de Delio ». Leur histoire avance lentement et crédiblement. Delio, fidèle à sa discrétion, ne veut pas exposer Julian : c'est une source de tendresse **et** de friction (Julian peut se demander s'il est caché ou protégé).

**Raphaël & Étienne.** Étienne travaille dans une galerie londonienne concurrente. Hésitations, attirance, rendez-vous, jalousies, complications. Histoire indépendante de celle de Delio.

**Sebastian & Isabelle.** Isabelle est charmante en public, jalouse en privé, maladroite, parfois simplement mal comprise. **Pas une méchante caricaturale.** Elle est une présence récurrente aux événements du groupe et une source de tension avec Charlotte.

### B8. La vie de luxe : fêtes, voyages, cadeaux

**Fêtes :** dîners de 20 à 50 personnes (différents des dîners privés de Delio), maisons et clubs privatisés, fleurs sur mesure, DJ, artistes, bars à cocktails, champagne, menus gastronomiques, chauffeurs. Budgets fictifs : anniversaire en club privé 20 000-40 000 £ ; soirée dans une grande propriété 40 000-100 000 £ ; anniversaire exceptionnel 150 000-300 000 £ ; week-end en villa 20 000-60 000 €.

**Destinations récurrentes :** Capri, Mykonos, Paros, Saint-Tropez, Monaco, Ibiza, Marrakech, Dubaï, Maldives, New York, Paris, Venise, **Grasse** (pour la maison de parfum), Courchevel, Gstaad, Saint-Moritz.

**Qui paie :** tout le monde. Sebastian loue une villa, Charlotte organise le séjour, Noah réserve les transports, Amara invite tout le monde à une expérience, Raphaël réserve un dîner, Delio offre des cadeaux ou un parfum unique. On ne compte pas chaque euro, mais la logique reste : chacun peut payer et chacun aime faire plaisir.

**Cadeaux :** montre vintage (~18 000 £), sac de créateur, bijou personnalisé, week-end surprise, pièce de collection, et le cadeau signature de Delio : **un parfum créé pour une seule personne**. Le cadeau doit avoir du sens pour la relation ; pas de concours de prix à chaque scène.

**Les folies de riches (au moins une par épisode) :** des décisions extravagantes prises sur un coup de tête, racontées avec humour et des détails précis. Privatiser un restaurant entier à 23 h parce que la table de six ne plaisait pas. Monter un restaurant éphémère en un après-midi (dans une serre, une galerie vide, sur un toit de Mayfair, sur le pont d'un yacht) avec un chef étoilé qui arrive en jet. Faire rouvrir une pâtisserie fermée à 2 h du matin pour un millefeuille. Un aller-retour en hélicoptère pour déjeuner sur un glacier. Louer un cinéma entier pour quatre. Faire jouer un quatuor à cordes dans une cuisine. Décider à minuit de partir à Paris pour un croissant. Fermer une boutique de Bond Street pour un essayage privé au champagne et en ressortir avec 100 000 £ de sacs. Racheter toute une collection capsule parce qu'« elle n'irait à personne d'autre ». Faire venir un joaillier et ses écrins à 1 h du matin. Chacun peut lancer la folie, pas seulement Delio, et les autres suivent, râlent ou surenchérissent. Les budgets restent des estimations fictives plausibles.

### B9. Les lieux

**Londres (centre de la série) :** Mayfair (appartement de Delio), Mount Street (boutique DEXY), Berkeley Square, Claridge's, Annabel's, The Lanesborough, The Connaught, Bond Street, la LSE, les galeries de Mayfair.
**Paris :** Odile, Maison Bilog, la place Vendôme, l'hôtel particulier familial, les défilés, les dîners.
**Grasse :** l'atelier de Mathilde, les champs de fleurs (rose centifolia en mai, jasmin en août-septembre), les essais.
**Méditerranée :** villas, yachts, beach clubs. **Montagne l'hiver :** chalets, réveillons.

### B10. Le calendrier mondain (pour rythmer les saisons)

- **Janvier-février :** retour à Londres, Paris (couture), Gstaad / Saint-Moritz.
- **Mars-avril :** préparation d'un lancement de parfum, Paris Fashion Week.
- **Mai :** Grasse et la récolte de la rose, fin de semestre.
- **Juin :** Londres, anniversaires, Serpentine Summer Party, préparatifs de vacances.
- **Juillet :** Méditerranée (Capri, Saint-Tropez, Mykonos), boutique éphémère.
- **Août :** Ibiza, Maldives, Marrakech, histoires sentimentales.
- **Septembre :** rentrée, fashion weeks, le jasmin à Grasse.
- **Octobre-novembre :** lancements, galas, dîners de collectionneurs.
- **Décembre :** fêtes, Courchevel, cadeaux, réveillons extravagants.

### B11. Ce qui est INTERDIT dans l'univers

- Transformer Delio en détective ; intrigues policières, enquêtes, documents mystérieux, messages anonymes, complots.
- Inventer des secrets de famille à chaque épisode.
- Anciennes intrigues **supprimées définitivement** : l'affaire des papiers, les anciens associés mystérieux d'Alain, Victor Sloane et Northbridge, l'enquête autour de la mère de Delio, l'affaire Harrington, les fuites d'informations autour de KST, l'ancienne marque de chaussures, **le projet de podcast**.
- Rendre les amis financièrement dépendants de Delio.
- Faire de Delio le propriétaire personnel de la fortune familiale, ou lui faire prendre seul des décisions à plusieurs millions.
- Faire d'Alain un père omniprésent ; faire d'Odile une simple mère riche.
- Faire de Julian un personnage sans vie propre.
- Transformer chaque soirée en scandale ; résoudre les intrigues trop vite ; mettre des cliffhangers artificiels à chaque scène ; passer dix épisodes sur une seule intrigue professionnelle.
- Montrer les dîners privés filmés par l'émission.
- Faire de l'art ou du Family Office le sujet principal d'un épisode : les affaires de substitution restent ponctuelles.
- Utiliser de vraies personnes (célébrités, personnalités) comme personnages qui parlent ou agissent. Les marques, hôtels et lieux réels sont autorisés comme décor.

### B12. ÉTAT DE CONTINUITÉ INITIAL
*(sert de point de départ au fichier de continuité)*

- **Date :** lundi 14 décembre, Londres. Fin du semestre à la LSE, saison des fêtes qui commence.
- **Delio :** à Londres. DEXY prépare un nouveau parfum pour le printemps (nom de code « Midnight Wax ») ; Mathilde a refusé les deux premières versions et Zoé cherche le lieu de la soirée de lancement. Le prochain dîner privé est en préparation (invités pas encore choisis).
- **Julian :** à New York pour ses études, relation toujours non définie, échanges réguliers, il pourrait venir pour les fêtes, rien n'est fixé.
- **Amara :** en stage à New York depuis septembre ; présente à distance.
- **Raphaël & Étienne :** rapprochement en cours, rien d'officiel.
- **Sebastian & Isabelle :** ensemble ; tension Isabelle / Charlotte non résolue.
- **Charlotte :** organise un projet de séjour pour le réveillon (destination en discussion : Gstaad ou Courchevel ; elle veut trancher avant le 20 décembre).
- **Noah :** fidèle à lui-même ; il a des contacts dans les médias qui pourraient intéresser DEXY.
- **Odile :** préparation d'un événement Maison Bilog à Paris pendant les fêtes.
- **Alain :** voyage beaucoup, passera les fêtes en famille si son agenda le permet.
- **Calendrier à venir :** fin du semestre à la LSE le samedi 19 décembre ; Noël les 24 et 25 décembre ; réveillon du cercle du mercredi 30 décembre au samedi 2 janvier (Gstaad ou Courchevel).

---

## PARTIE C — RÈGLES D'ÉCRITURE DES HISTOIRES
*(à copier dans `content/regles-ecriture.md`)*

### C1. Le format

- Narration à la **troisième personne**, au présent ou au passé (garder le même choix dans tout l'épisode).
- Titre : `# Épisode N — « Titre accrocheur »` (titres drôles et chics, ex. « Darling, Londres n'est pas prête »).
- Une ligne d'ambiance en italique sous le titre : le lieu et la date exacte du jour où l'épisode commence (ex. *Mayfair, mardi 22 décembre*).
- **Scènes titrées** : `### Scène 1 — Mayfair, 8 h 40`.
- **Confessionnaux** dans des citations Markdown :
  `> **CONFESSIONNAL — CHARLOTTE**`
  `> « … »`
- Messages du groupe : `**THE USUAL SUSPECTS** — Sebastian : …`.
- Images de décor : balise `[[decor: … | …]]` seule sur sa ligne, au début d'une scène qui change de lieu (voir A4 bis) : 2 ou 3 par épisode, jamais plus de 3, pour des lieux seulement (jamais de personnes). Si la demande donne une liste de décors disponibles, la partie avant la barre est une clé de cette liste ; après la barre vient la légende en petites capitales (ex. `[[decor: palace | CLARIDGE'S — LONDRES]]`). L'histoire doit rester parfaitement compréhensible sans elles : c'est le texte qui fait voir les lieux.
- **L'addition** : après la dernière scène, chaque épisode se termine par une citation Markdown qui récapitule ses dépenses marquantes, comme un générique de fin : 3 à 6 lignes (quoi, où, qui a payé, combien) et un total, en estimations fictives, avec une pointe d'humour.
  `> **L'ADDITION**`
  `> - Essayage privé fermé au public, Bond Street (Delio) : 64 000 £`
  `> - Millefeuille de 2 h du matin, pâtisserie rouverte (Noah) : 4 200 £`
  `> **Total de l'épisode : 68 200 £**`
- Dialogues au format théâtre (`**DELIO :** « … »`) ou intégrés au récit ; rester cohérent dans l'épisode.

### C2. La structure d'un épisode (souple, pas une checklist)

1. Une ouverture forte (voir C10) : le quotidien d'un ou plusieurs personnages, ou directement l'action.
2. Un moment DEXY (atelier, boutique, réunion, soirée) ou à la LSE, si pertinent ; plus rarement, une affaire de substitution pour ses parents.
3. Des scènes en petit comité (deux ou trois personnages).
4. Un événement central : dîner privé, lancement, fête, voyage, anniversaire… et au moins une **folie de riche** (voir B8).
5. Des conversations privées et des confessionnaux (2 à 5 par épisode).
6. Une évolution concrète d'au moins une relation.
7. Une fin qui donne envie de lire la suite, **sans cliffhanger artificiel** : une émotion, une décision, une invitation, un message.

Certains épisodes sont calmes et doux (lecture du soir) : un dimanche à Mayfair, un essai olfactif à Grasse, une conversation nocturne au téléphone. C'est voulu.

### C3. Les dîners privés à l'écrit

Quand un épisode montre un dîner :
- préparer en amont (Inès, la liste d'invités, le placement, le menu, le parfum de la soirée) ;
- présenter chaque invité fictif en une ou deux lignes vivantes (nom, origine, métier, un détail marquant) ;
- faire vivre la conversation : des idées, de l'esprit, des débats élégants ;
- rappeler subtilement que **les caméras sont restées dehors** (un confessionnal *après coup* où Delio refuse d'en dire plus fonctionne très bien) ;
- toujours une petite chose qui déraille, gérée avec élégance.

### C4. Les dialogues

Naturels, vivants, souvent très drôles. Delio peut être cinglant :
> **CHARLOTTE :** « Tu as encore changé de tenue ? »
> **DELIO :** « Je respecte les différentes étapes de la journée. »
> **NOAH :** « Tu vas à un dîner, pas au Met Gala. »
> **DELIO :** « Et pourtant, vous êtes tous habillés comme pour une réunion de copropriété. »

Chaque personnage a **sa voix** (voir B6) : Amara directe, Charlotte pragmatique, Raphaël théâtral, Noah spontané, Sebastian compétitif, Julian posé et observateur, Inès ironique, Odile feutrée et tranchante, Alain bref et calme, Mathilde exigeante et poétique, Hugo factuel, Zoé survoltée et cash.

### C5. Les détails matériels

On veut **des détails précis** : marques, tenues, bijoux, voitures, hôtels, restaurants, villas, menus, vins, notes olfactives (cuir, oud, rhum, tabac blond, vanille noire, rose noire, encens, iris, ambre gris…), prix et budgets. Les prix doivent être **plausibles** et présentés comme **estimations fictives** quand ils sont inventés (ex. « environ 32 000 £ (estimation fictive) »), jamais comme des tarifs officiels.

**Le luxe se vit à chaque scène.** Delio et ses amis ne vivent jamais une journée ordinaire : pas de balade anodine, pas de métro, pas de café à emporter comme tout le monde. Même un mardi tranquille passe par une voiture avec chauffeur, un essayage privé, une table impossible à obtenir, un achat à cinq ou six chiffres (voir le train de vie, B2). On voit l'argent circuler concrètement : ce qu'on achète, où, pour combien, ce qu'on offre, ce qu'on réserve sur un coup de tête. Ce n'est jamais de la vantardise : c'est leur normalité, racontée avec humour.

### C6. Le rythme

Mélanger : ni un épisode rempli uniquement de soirées et de vêtements, ni un épisode uniquement de réunions. Les histoires avancent **en parallèle** ; tous les personnages ne sont pas dans chaque scène, mais **aucun ne disparaît** trop longtemps. Les moments ordinaires rendent les personnages attachants.

**Un récit animé, jamais plat :**
- Montrer plutôt que résumer : des scènes jouées, avec des répliques, des gestes et des réactions, plutôt que des paragraphes qui racontent ce qui s'est passé.
- Chaque scène a un enjeu ou un retournement : une pique, une surprise, un plan qui déraille, une décision prise sur un coup de tête.
- Des dialogues qui fusent : interruptions, répliques qui se répondent, running gags d'un épisode à l'autre.
- Varier les tempos : une scène courte et nerveuse, puis une scène qui prend son temps.

### C7. Ton et limites

- Romance et sexe : les personnages sont des adultes qui ont une vraie vie amoureuse et sexuelle. Des scènes intimes apparaissent régulièrement quand une relation s'y prête (pas à chaque épisode). On **laisse deviner** plutôt que de montrer : la tension qui monte, un regard qui dure, le premier baiser, des mains qui hésitent puis n'hésitent plus, la chaleur, le souffle, la peau, un frisson, ce qu'ils se murmurent, la maladresse et le rire ; puis une ellipse (une porte qui se ferme, une lumière qu'on éteint, la scène qui coupe) et le lendemain matin. Des sensations plutôt que de l'anatomie : jamais de description crue. Écrit avec chaleur et réalisme, sans pudeur excessive ni ton mécanique. Toujours entre adultes consentants.
- Alcool et fêtes : oui, avec le ton d'une série glamour ; pas de glorification de la drogue.
- Humour : piquant, jamais méprisant envers des groupes de personnes.
- Langue : **français**, avec des expressions anglaises naturelles pour un cercle londonien (« darling », « obviously », « the usual suspects »).

### C8. Respect de la continuité

Avant d'écrire, lire l'état de continuité et les résumés précédents. Ne jamais contredire un fait établi (âges, fortunes, relations, lieux où se trouvent les personnages, cadeaux déjà offerts). Si l'utilisateur donne une idée qui contredit la continuité, la suivre (l'utilisateur a toujours raison) et l'intégrer de façon crédible.

### C9. Le temps qui passe

- **Chaque épisode fait avancer le calendrier.** On ne reste jamais plusieurs épisodes bloqués dans la même semaine, sauf si le lecteur le demande.
- La date de départ de l'épisode est donnée dans la demande : la respecter et l'écrire dans la ligne d'ambiance. Un épisode peut couvrir quelques heures ou plusieurs jours ; les scènes indiquent le moment (jour, heure).
- **Ce qui est prévu finit par arriver.** Quand la date d'un événement prévu (Noël, réveillon, voyage, lancement, dîner, anniversaire) tombe dans la période de l'épisode, il a lieu dans l'épisode. On ne le repousse pas indéfiniment ; s'il est annulé ou déplacé, c'est raconté, avec une vraie raison et une nouvelle date.
- Les saisons suivent le calendrier mondain (B10) : après les fêtes viennent janvier, la couture et la montagne, puis le printemps et le lancement du parfum, et ainsi de suite.

### C10. Des épisodes qui ne se ressemblent pas

Comme dans une vraie série, chaque épisode a sa couleur, et l'histoire avance d'un épisode à l'autre.
- **Le format.** La demande donne en général un format pour ce soir (choral, une seule nuit, 24 heures de fast life, le voyage, le point de vue d'un ami, huis clos, le grand soir, Londres–New York, chacun sa version, épisode doux) : le suivre, en le combinant avec ce que le calendrier impose (si Noël tombe ce soir-là, c'est Noël raconté dans ce format).
- **Jamais la même ouverture.** Pas toujours Delio qui se réveille à Mayfair : ouvrir sur un autre personnage, au milieu d'une action, par un message, une dispute, un départ, une arrivée, une scène de nuit.
- **Ne pas se répéter.** La demande rappelle ce qui a été raconté récemment (ouvertures, lieux, folies) : changer de lieux, d'heures, de personnages au centre, d'événement et de folie. Une folie déjà faite ne revient pas, sauf comme running gag assumé.
- **Des fils qui avancent.** Chaque épisode reprend les intrigues là où elles en étaient, en fait avancer au moins deux, en referme parfois une et en ouvre parfois une nouvelle. Les conséquences d'un épisode se voient dans le suivant : une dispute laisse des traces, un cadeau est porté, une promesse est tenue ou non.
- **Des transitions nettes.** Le début de l'épisode se raccroche à la fin du précédent : on comprend combien de temps a passé et ce qui s'est passé entre-temps, en une ou deux touches, sans récapitulatif.

---

## PARTIE D — CRITÈRES DE RÉUSSITE

Le projet est réussi quand :
1. Je lance `npm run dev`, j'ouvre le site sur mon téléphone, j'appuie sur « Raconte-moi la suite » et un épisode s'écrit en streaming dans un beau lecteur sombre.
2. L'épisode respecte la bible : bonnes voix, bons détails, confessionnaux, pas d'intrigue interdite.
3. L'épisode suivant se souvient de ce qui s'est passé (continuité mise à jour automatiquement, modifiable à la main).
4. Je retrouve tous mes épisodes dans la bibliothèque.
5. Rien ne plante si la clé API manque : un message clair m'explique quoi faire.
6. Ça se lit comme un livre : le texte domine, les images de décor sont rares, petites et désactivables.

Commence par me proposer l'arborescence du projet, puis construis-le étape par étape. Teste la génération d'un premier épisode à la fin.
