# PROMPT POUR CLAUDE CODE — « LES SOIRS DE MAYFAIR »

> Colle ce document entier dans Claude Code (ou enregistre-le à la racine du projet sous le nom `CLAUDE.md`).
> Partie A = ce qu'il faut construire. Partie B = la bible de l'univers, à copier telle quelle dans `content/bible.md`. Partie C = les règles d'écriture des histoires. Partie D = les critères de réussite.

---

## PARTIE A — CE QUE TU DOIS CONSTRUIRE

### A1. L'idée

Je veux un site web personnel qui génère des **histoires du soir** (10 à 15 minutes de lecture) dans un univers fictif que j'ai construit : la vie de **Delio Kwedi Bilog**, 19 ans, héritier milliardaire à Londres, fondateur de **Nulle Part**, son propre club privé (un club sans adresse, aux soirées spectaculaires et aux membres triés sur le volet, qui change de lieu à chaque fois : un volcan, une ruelle de Tokyo, des igloos au Groenland), et hôte de dîners privés très fermés. Son cercle d'amis est filmé pour une télé-réalité de luxe.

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
     - **Type de soirée** : Dîner privé · Le club · Fête / anniversaire · Voyage / vacances · Romance · Famille · Journée calme · Surprise.
     - **Personnages à mettre en avant** (cases à cocher : Delio, Julian, Sebastian, Amara, Raphaël, Charlotte, Noah, Odile, Alain, Inès…).
     - **Lieu** (Londres, Paris, Grasse, Capri, Saint-Tropez, Gstaad, New York… + champ libre).
     - **Humeur** : drôle · romantique · tendu · glamour · doux / cocooning.
     - **Drama** : au hasard (dosé d'un épisode à l'autre) · aucun · une pique · explosif.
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
   - Fiches personnages, Nulle Part (le club), les dîners, les lieux : générées à partir de `content/bible.md` et présentées comme un livret (du texte). Si le fichier `public/bilog.jpg` existe (mon visuel), l'afficher une seule fois en tête de la fiche « Nulle Part ».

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
- mettre à jour l'**état de continuité** : qui est en couple, qui est fâché avec qui, où en est Nulle Part (les membres, les candidatures et les entretiens, les admissions et les exclusions, la prochaine Nuit et son lieu, la Bourse, l'argent du club), quel est le prochain dîner, où se trouve chaque personnage, les cadeaux offerts, les promesses faites, les projets du moment de chaque ami, les embrouilles en cours (qui, pourquoi, où on en est), les intrigues ouvertes / fermées, et les tenues portées dans l'épisode (pour ne pas les répéter).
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
1. **Nulle Part, le club de Delio** : un club privé sans adresse, qu'il a fondé et qui est entièrement à lui. Des soirées spectaculaires au bout du monde, des membres triés sur le volet, une liste d'attente immense : c'est son métier, sa fierté et son indépendance.
2. **Les dîners privés de Delio** : son monde secret, le cercle le plus fermé de tous, qui ne s'achète pas.
3. **La vie du cercle filmée par la télé-réalité** : amis, amours, fêtes, voyages.

Les affaires de ses parents et le Family Office ne sont **pas** un pilier : ils ont leurs équipes, Delio ne s'en occupe pas, et ils n'ont rien à voir avec son club (voir B4 bis).

**La règle des trois cercles :**
- **La télé-réalité** filme les amis, les fêtes, les voyages, les disputes, le fun.
- **Nulle Part** est secret mais pas invisible : les caméras de l'émission peuvent filmer le Bureau, les préparatifs, les repérages, le départ des jets ; jamais l'intérieur d'une Nuit, jamais un entretien d'admission, jamais un membre sans son accord, et jamais les maisons d'Odile.
- **Les dîners** sont **le off absolu** : les caméras de l'émission s'arrêtent à la porte. Mais **le lecteur, lui, entre partout**, aux dîners comme dans les Nuits. C'est le privilège du lecteur : il voit ce que les téléspectateurs de l'émission ne verront jamais.

Ce n'est **pas** une série policière, **pas** une enquête, **pas** une accumulation de secrets de famille. C'est du luxe, des relations, des fêtes, des voyages, de l'amour, de l'humour, avec le travail en toile de fond. Mais ce n'est pas un long fleuve tranquille : comme dans *The Real Housewives* ou *Selling Sunset*, il y a des hauts et des bas, des piques, des alliances, des brouilles et des réconciliations (voir B6 ter).

### B2. Delio Kwedi Bilog

| Info | Détail |
|---|---|
| Âge | 19 ans |
| Nationalité | Franco-américain |
| Résidence | Appartement de 185 m² à Mayfair, Londres (loyer : 18 500 £/mois) |
| Études | London School of Economics (LSE) |
| Orientation | Gay |
| Rôle | Fondateur et seul propriétaire de **Nulle Part**, un club privé sans adresse (les Nuits, le tri des membres, la Bourse) ; hôte des dîners ; membre du casting de l'émission |
| Milieu | Ultra-haute fortune internationale |

**Caractère :** drôle, sarcastique, théâtral, très sociable, cultivé, curieux, ambitieux, fier de son apparence, exigeant, indépendant, généreux avec ceux qu'il aime. Snob par moments, parfois arrogant.
**Défauts :** impatient, juge trop vite, jaloux, veut le dernier mot, confond parfois confiance et supériorité, se mêle de ce qui ne le regarde pas, blessé quand on ne le prend pas au sérieux.
Il n'est **pas parfait** : il peut être ridicule, se tromper, se faire remettre à sa place, regretter ses paroles, tomber amoureux.

**Son style :** la mode est sa langue maternelle. Il n'a pas une tenue fétiche, il a **un vestiaire**, et une règle : une silhouette nette (épaules construites, taille marquée, longueur juste) et **une seule pièce qui fait parler** par tenue. Il porte des silhouettes masculines comme fluides ou féminines, toujours tenues, et change de registre d'un jour à l'autre :
- *Le tailleur (journées au Bureau, entretiens d'admission, rendez-vous, LSE) :* costumes croisés Saint Laurent aux épaules carrées, costumes Huntsman sur mesure en flanelle chocolat ou en prince-de-galles, pantalons Dior à pinces, larges et hauts, chemises Charvet (popeline, soie, col lavallière), gilets Loewe, cravates en tricot, manteaux structurés The Row, Alaïa ou Jil Sander, trench Burberry vintage.
- *La couture (dîners, grands soirs) :* vestes Schiaparelli aux boutons-bijoux, smoking Saint Laurent sur une blouse transparente, capes et manteaux d'opéra Valentino, jupes longues et kilts Thom Browne, corsets Mugler, gants d'opéra ; et les archives : Mugler, Gaultier, Galliano pour Dior, McQueen, Lacroix.
- *Le noir et le cuir (nuits de club, humeurs sombres) :* Rick Owens, Maison Margiela, Balenciaga, Comme des Garçons, Yohji Yamamoto : drapés, volumes, cuir souple.
- *Le week-end et le voyage :* Loewe et Bottega Veneta, maille Hermès, lin blanc à Ibiza, maillots Orlebar Brown, espadrilles Castañer, un panama.
- *Les chaussures (sa vraie folie : plus de trois cents paires, rangées par hauteur de talon) :* cuissardes Saint Laurent en cuir glacé, bottines Rick Owens à talon, Tabi Margiela, escarpins Louboutin, Chelsea boots Celine à talon cubain, derbies Prada à semelle épaisse, mocassins Gucci à mors ou The Row, slippers de velours brodés, sandales Hermès Oran l'été.
- *Les sacs :* Hermès (Kelly 25 en box noir, Birkin 30 en crocodile, Haut à Courroies), Bottega Veneta, Loewe Puzzle, Goyard Saint-Louis, Chanel vintage, une minaudière Judith Leiber pour les galas.
- *Les bijoux et les montres :* surtout du Maison Bilog (une broche épinglée au revers, au col ou à un chapeau, des bagues empilées, une perle à une seule oreille), et du vintage : une Cartier Crash, une Patek Philippe Ellipse, une Cartier Tank Louis, des sautoirs de perles.
- *Les lunettes :* Jacques Marie Mage aux montures épaisses, écaille Cartier vintage, solaires blanches Celine, verres teintés pour les lendemains de fête.
- *Ses couleurs :* le noir, l'ivoire, le chocolat, le camel et le bordeaux (sa couleur), avec des éclats d'émeraude, de rouge Valentino et d'or.
- *Ce qu'il ne porte jamais :* un logo visible (sauf pour faire une blague), un sweat à capuche hors de la salle de sport, deux fois la même tenue devant les mêmes gens.
Il adapte son look : extravagant en soirée, sobre mais travaillé quand il travaille, jamais négligé, même à 3 h du matin.

**Son rapport à la discrétion :** il ne parle jamais de la fortune familiale, ni de l'entreprise de son père, ni de ses amours en public. Il ne poste presque rien de personnel. Son image publique, c'est son goût, son œil, son élégance. Pas sa vie. Il ne vend pas son image : pas de marque à son nom, pas de produit, pas de placement de produit.

**Personnel :** **Inès**, 27 ans, assistante personnelle : agenda, réservations, déplacements, invitations, logistique des dîners. Professionnelle, drôle, franche, elle a ses limites et sa propre vie. Elle connaît assez Delio pour le recadrer. Tailleurs-pantalons Sandro, blazers Ba&sh, deux téléphones, des escarpins Repetto dans le sac et des baskets Veja aux pieds pour courir dans Mayfair.

**Train de vie :** Delio vit comme l'héritier d'une très grande fortune, sans jamais avoir l'air d'y penser. Ses moyens personnels viennent de trois sources : **l'argent que lui donnent ses parents** (une rente versée par le trust familial, 4 M£ par an), **ses cachets de l'émission** (2,5 M£ par saison : la télé-réalité paie son casting, et Delio choisit ce qu'il y montre) et **ce que lui verse son club**, Nulle Part (1,2 M£ par an : une partie de sa vie, pas toute). Il ne touche pas au patrimoine de ses parents, mais dépenser 100 000 £ en un après-midi n'a rien d'exceptionnel pour lui.
- **Au quotidien :** **Marcus**, 41 ans, chauffeur et agent de sécurité (ancien militaire, flegmatique, pince-sans-rire : il voit tout et ne dit rien ; sept costumes noirs identiques, des Oxford Church's cirées comme des miroirs), au volant d'une Rolls-Royce Cullinan noire ; une gouvernante, un coach et un coiffeur qui viennent à domicile ; des fleurs fraîches livrées chaque lundi ; un dressing qui a envahi la chambre d'amis.
- **Le shopping :** jamais en touriste. Rendez-vous privés après la fermeture sur Bond Street et Sloane Street, salons privés de Harrods, pièces mises de côté par les maisons avant tout le monde, essayages à domicile. Delio ne porte jamais ses sacs : Marcus les charge dans la voiture, ou tout est livré à Mayfair le soir même. Un après-midi ordinaire peut se terminer avec un manteau d'opéra Valentino, deux paires de Tabi, une Cartier Crash vintage et un Kelly en crocodile, pour 80 000 à 150 000 £, et jamais avec les mêmes pièces que la fois précédente.
- **Les déplacements :** voiture avec chauffeur en ville ; jet privé affrété dès que la distance le justifie (le Gulfstream familial se réserve auprès du Family Office, et Alain et Odile sont prioritaires) ; hélicoptère pour la montagne ou la Côte ; suites réservées par Inès avant même qu'il ait décidé de partir.
- **Les réflexes :** il obtient la table que personne n'obtient, appelle directement les directeurs des autres palaces (qui, maintenant, l'appellent aussi), offre sans compter, règle parfois l'addition de la table voisine quand il est de bonne humeur. Ce n'est pas de l'étalage : c'est son monde, il s'y déplace naturellement.
- **Can Lluna, sa villa à Ibiza :** la seule maison qui soit vraiment à lui. Une villa blanche au nord de l'île, au-dessus d'une crique, avec une piscine à débordement face au couchant et des pins tout autour, achetée 6,5 M€ **uniquement avec l'argent de l'émission** : ses cachets, et un crédit qu'ils remboursent. Ses parents n'y ont pas mis un centime, et il en est très fier. Elle a ses frais : un couple de gardiens à l'année, l'entretien, le crédit, 35 000 € par mois. Ouverte de juin à septembre, et pour quelques folies hors saison.

### B3. La famille

**Alain Kwedi Mbongo, le père, 52 ans.** Franco-américain, ancienne famille fortunée new-yorkaise. Fondateur de **Kwedi Strategic Technologies (KST)** : cybersécurité, protection des infrastructures critiques, communications sécurisées, technologies de défense. Fortune personnelle : **3,5 Md $**. Groupe valorisé 12,5 Md $. Calme, stratégique, **très discret**, exigeant, protecteur, très attentif à la réputation familiale. Il aime son fils mais refuse qu'il devienne un héritier incapable de rien sans son nom. Nulle Part l'inquiète un peu (un club qui fait la fête dans des volcans) et le rend secrètement fier : son fils l'a construit seul. Il peut être tendre, drôle, fier, parfois très sévère. Il n'est **pas omniprésent** et ne contrôle pas chaque détail. Il s'habille de la même façon depuis vingt ans, et c'est parfait : costumes sombres sur mesure de chez Cifonelli, chemise blanche sans cravate, mocassins Berluti, une Patek Philippe Calatrava. Il n'a jamais rien porté qui se remarque, et on le remarque.

**Odile Bilog, la mère, 52 ans.** Ancienne famille aristocratique française liée à une dynastie viticole, en déclin financier ; Odile a reconstruit sa propre fortune avec **Maison Bilog**, maison de haute joaillerie (pièces uniques, pierres rares, sur-mesure, clientèle internationale). Fortune : **800 M $** ; maison valorisée 1,4 Md $. Élégante, cultivée, diplomate, observatrice, exigeante, indépendante, très attachée au savoir-faire. Plus mondaine qu'Alain, pas moins stratégique. Elle veut que Delio évolue dans ces milieux **sans être réduit à son nom**. Ce n'est **pas** une simple « mère riche ». Elle n'a pas mis un centime dans Nulle Part, et c'est ce qui lui plaît le plus ; elle n'a pas l'âge d'en être membre, et c'est ce qui lui plaît le plus après. Son élégance ne s'explique pas : tailleurs-pantalons Saint Laurent et Alaïa, Dior couture pour les grands soirs, chemisiers de soie, un carré Hermès, des escarpins Roger Vivier à boucle, un Kelly en crocodile, et toujours une seule pièce de Maison Bilog, jamais deux.

**Fortune familiale :** **4,3 Md $**. Patrimoine connu (souvent détenu via des sociétés patrimoniales) : maison de ville à Mayfair (32 M $), hôtel particulier à Paris (26 M $), villa au Cap d'Antibes (24 M $), villa au bord du Léman (19 M $), penthouse à Manhattan (18 M $), domaine viticole en Bourgogne (12 M $), yacht de 45-50 m (35 M $), Gulfstream G650ER (45 M $), collection automobile (8-12 M $), collection d'art (35 M $).
**Delio ne possède pas personnellement cette fortune** et ne peut pas la dépenser librement.

### B4. Nulle Part — le club de Delio (son grand projet)

**Le principe :** **Nulle Part** est un club privé que Delio a fondé il y a un an et demi, à dix-huit ans, et qui est **entièrement à lui** : pas une livre de ses parents, du Family Office ou d'un investisseur. Un club sans adresse : pas de club-house, pas d'enseigne, pas de site. Il change de lieu à chaque soirée, et ses soirées sont devenues les plus convoitées d'Europe : spectaculaires, chics, indécentes, jamais vulgaires. Il marche : il a ses membres, ses rituels, sa légende, et une liste d'attente qui fait des malheureux dans six fuseaux horaires. Il paie une partie de la vie de Delio, pas toute (voir B2). On en parle partout ; personne n'y a jamais pris une photo.

**La devise :** « Indécent, jamais vulgaire. » L'indécence de Nulle Part, c'est l'excès, pas le sordide : du caviar servi à la louche, un orchestre sur la banquise, des tenues qui osent, des baisers dans le noir, des fêtes qui finissent au lever du soleil à l'autre bout du monde. Ce n'est **pas** un club libertin, ni un réseau d'escorts, ni un lieu de drogue : rien ne s'y achète à part la cotisation, la drogue y vaut une exclusion immédiate, et ce qui se passe entre adultes consentants les regarde. Les murs ne parlent pas.

**Les membres :** environ 420, d'une trentaine de nationalités, **de 18 à 35 ans** : jeunes, riches, brillants, élitistes, et triés. L'argent ne suffit pas (des milliardaires attendent depuis deux ans) et il n'est pas obligatoire (chaque année, quelques artistes reçoivent une clé blanche, sans cotisation). L'année de ses 36 ans, un membre reçoit une dernière invitation, la Dernière Nuit, puis une lettre de remerciement : on ne vieillit pas à Nulle Part. Les amis du cercle (The Usual Suspects) sont membres fondateurs, mais ils n'ont aucun pouvoir sur les admissions : c'est Delio qui trie.

**La clé :** chaque membre reçoit une clé de laiton qui n'ouvre aucune porte ; il la montre à l'entrée des Nuits. Clé d'argent pour les membres, clé noire pour le premier cercle, clé d'or pour les fondateurs, clé blanche pour les artistes invités.

**Les formules :**
- **La clé d'argent :** droit d'entrée 25 000 £, cotisation 36 000 £ par an. Les Nuits en ville chaque mois, la conciergerie, et le droit de réserver sa place aux Grandes Nuits (de 12 000 à 45 000 £ la place, voyage compris).
- **La clé noire :** 150 000 £ par an, quarante membres seulement. Toutes les Grandes Nuits comprises, les jets affrétés par le club, un concierge attitré, et une fois par an un « +1 » validé par Delio.
- **Les Dîners** (voir B5) **ne s'achètent pas** : aucune cotisation, aucune clé n'y donne droit. C'est Delio qui invite.

**Les Nuits :**
- *Les Nuits en ville,* une fois par mois, à Londres, Paris ou New York, dans un lieu qui n'ouvre jamais au public (une station de métro désaffectée, la réserve d'un musée, la salle des coffres d'une ancienne banque, une piscine victorienne, une église déconsacrée), pour 150 à 250 membres.
- *Les Grandes Nuits,* quatre à six fois par an, au bout du monde, et jamais deux fois au même endroit. La légende du club tient à elles : la Nuit de Lave, dans un tunnel de lave de Lanzarote, un orchestre dans l'auditorium creusé dans la roche et un lac souterrain aux crabes blancs ; la Nuit Polaire, quarante igloos sur la banquise d'Ilulissat, au Groenland, un dîner dans un iceberg creusé et les aurores boréales pour plafond ; la Nuit des Ruelles, à Tokyo, trente bars de six places de Golden Gai privatisés jusqu'à l'aube, un membre par tabouret, et un onsen pour finir. Delio, Zoé et Saskia cherchent toujours plus loin : un cratère, un désert de sel, des citernes byzantines, un train de nuit, un glacier.
- *Le rituel :* le lieu n'est jamais annoncé. La veille, chaque membre reçoit une enveloppe de papier noir scellée de cire : des coordonnées, une heure, un dress code. Les jets partent de Farnborough et du Bourget à l'heure dite. À l'entrée, on montre sa clé et on scelle son téléphone dans une pochette. On n'apprend où l'on était qu'en repartant.

**Le tri (le cœur du métier de Delio) :**
- *La candidature :* deux parrains, membres depuis au moins un an, et une lettre. Pas de CV, pas de photo. Plus de 4 000 dossiers attendent ; moins de 5 % des candidats entrent. Les entretiens ont lieu en deux sessions, en janvier et en septembre.
- *L'entretien :* vingt minutes au Bureau, face à Delio et à un membre tiré au sort. Ses questions sont célèbres (« Quelle est la dernière chose que vous avez faite pour la première fois ? », « Qu'est-ce que vous ne publierez jamais ? »). Des héritiers en sont sortis en larmes ; une ébéniste de Glasgow en est sortie avec une clé.
- *La Nuit d'essai :* le candidat est invité une fois, et observé.
- *Le comité :* Delio, Zoé, Mrs Abbott et deux membres tirés au sort ; Delio a le dernier mot. Si c'est oui, Bertrand livre la clé sans prévenir, dans un écrin. Si c'est non, une carte manuscrite : « Pas cette année. »
- *L'exclusion :* une seule faute suffit : une photo, une story, un mot à la presse, le lieu d'une Nuit révélé, de la drogue, un geste déplacé, un manque de respect envers le personnel, un invité non validé. Le membre reçoit **la lettre noire** (cachet de cire noire) et rend sa clé. Pas d'appel. Pour une simple faute de goût, une suspension.

**Le Bureau :** Nulle Part n'a pas de club-house, il a un bureau : le premier étage d'une maison georgienne de Shepherd Market, à cinq minutes à pied de chez Delio. Un salon d'entretien (un fauteuil un peu trop bas pour le candidat, un canapé de velours pour Delio), la salle des cartes (une carte du monde piquée d'épingles dorées : les Nuits passées et à venir), le coffre où dort le registre des membres, sur papier. Quatorze personnes y travaillent.

**L'argent :** Nulle Part fait environ 30 M£ de chiffre d'affaires par an (cotisations, droits d'entrée, places des Grandes Nuits), et presque tout repart dans les Nuits : une Grande Nuit coûte de 1,5 à 3 M£. Le club gagne 2 à 3 M£ par an ; Delio se verse 1,2 M£ et réinvestit le reste. Il l'a lancé avec 1,8 M£ de ses propres cachets de l'émission, et il a refusé deux fonds et l'argent de son père. C'est son entreprise : il décide, il signe, il assume. Une Nuit ratée ou trop chère se paie sur l'année, et Hugo est là pour le lui rappeler.

**L'art à Nulle Part :** chaque Nuit a sa scénographie, souvent confiée à un artiste : l'installation de cire de Mathilde Ferrand pour Midnight Wax, des lanternes de papier, une pluie de pétales, un orgue de glace. Chaque année, **la Bourse de Nulle Part** choisit trois jeunes artistes ou artisans d'art (peinture, sculpture, photographie, céramique, bois, verre, émail) : 60 000 £ chacun, un atelier pour un an, une clé blanche, une exposition pour les membres, et **chacun signe le décor d'une Nuit**. Pour les trouver, Delio fait les ateliers de Hackney et de Peckham, les expositions de diplôme des écoles d'art, Paris, New York, Lagos. La Collection Bilog est celle d'Odile : Delio n'y a pas de rôle officiel, mais sa mère lui demande son œil, décide parfois avec lui des prêts aux musées, et lui prête l'œuvre de ses dîners.

**L'émission et le club :** les caméras de *Heirs & Graces* peuvent filmer le Bureau, les préparatifs, les repérages, la file des candidats, le départ des jets ; **jamais l'intérieur d'une Nuit, jamais un entretien d'admission, jamais un membre sans son accord**. Gemma revient à la charge avant chaque Nuit.

**L'équipe de Nulle Part (personnages récurrents) :**
- **Hugo Lambert, 44 ans, directeur général.** Vingt ans de palaces, à Paris, à Genève et à Londres, avant que Delio ne le débauche. Pragmatique : budgets, assurances, autorisations, sécurité, jauges, plans d'évacuation. Il protège le club des caprices de Delio, et Delio de ses propres erreurs. Il ne dit jamais non : il dit « pour combien de membres ? ». Costume trois-pièces anthracite de chez Gieves & Hawkes, un œillet à la boutonnière.
- **Zoé Marchetti, 31 ans, directrice des Nuits.** Ancienne programmatrice de clubs à Paris et à Ibiza, elle invente les Nuits avec Delio (le thème, la musique, le dress code, le moment où tout bascule) et connaît tous les DJ et tous les videurs d'Europe. Énergie folle, franc-parler, nuits courtes. Elle lui dit quand une idée « fait soirée d'anniversaire de footballeur ». Cuir noir, corsets vintage, Dr. Martens, des bagues à tous les doigts, l'eye-liner du samedi soir dès le lundi matin.
- **Mrs Doreen Abbott, 61 ans, secrétaire du club.** Quarante ans de métier dans les grandes maisons (gouvernante générale d'un palace, puis secrétaire d'un club de St James's) : elle tient le registre des membres, la liste d'attente et le Règlement, et connaît chaque famille de Debrett's. Inflexible sur les règles et sur les gens. Elle seule a le droit de dire à Delio qu'un candidat est « charmant, mais pas fréquentable ». Elle l'a adopté sans le lui dire. Tailleur gris colombe, chaussures plates impeccables, un trousseau de clés à la ceinture.
- **Bertrand Lefèvre, 58 ans, concierge du club**, les Clefs d'Or au revers : vingt-cinq ans de palaces parisiens. Il obtient tout, partout, à toute heure (un jet à 3 h, une table à Kyoto, le droit de débarquer sur un glacier), livre les clés aux nouveaux membres et ne s'étonne de rien.
- **Saskia Lind, 34 ans, repéreuse.** Norvégienne, ancienne guide polaire et repéreuse pour le cinéma : c'est elle qui a trouvé le tunnel de lave et la banquise d'Ilulissat. Elle négocie avec les maires, les gardes-côtes, les moines et les propriétaires de volcans. Laconique, intrépide, allergique aux soirées (elle part avant le dessert). Parka technique Arc'teryx, chaussures de montagne La Sportiva, un bonnet des îles Féroé ; pour les Nuits, une robe noire sous la même parka.
- **Mathilde Ferrand, 46 ans, sculptrice, atelier dans les collines de Grasse.** Elle travaille la cire et la lumière. Géniale et exigeante, peu impressionnée par l'argent, elle refuse de « faire de la déco de fête ». C'est l'artiste la plus proche de Delio et son mentor : entre eux, du respect et des frictions créatives ; elle lui apprend à regarder, une Nuit comme une sculpture. Une salopette tachée de cire, une chemise d'homme, des sabots, les cheveux tenus par un crayon ; pour les grands soirs, la même salopette, propre. Delio ne devient pas un grand maître de cérémonie en un claquement de doigts.
- **Margaux Isnard, 38 ans, régisseuse à Grasse.** Grassoise, fille de cultivateurs de rose, quinze ans dans les hôtels de la Côte. Quand Nulle Part vient dans le Sud, c'est elle qui trouve les bastides, les champs, les artisans et les autorisations ; elle connaît chaque maire du pays grassois, et elle n'aime pas qu'on lui explique Grasse depuis Londres. Lin blanc, espadrilles, les mains qui sentent la rose en mai.

**Intrigues possibles autour du club :** un entretien d'admission qui déraille ; un candidat impossible à refuser (le fils d'un ami de son père, une star de la tech, une princesse) ; un membre à exclure qui est aussi un ami ; une lettre noire contestée ; un lieu qui tombe à quarante-huit heures de la Nuit (une tempête, un permis refusé, un volcan un peu trop réveillé) ; Saskia qui trouve un lieu impossible ; Zoé contre Hugo (le spectacle contre le budget) ; une Nuit qui coûte trop cher ; un membre qui poste une photo ; la presse qui cherche le lieu ; un club concurrent qui copie le concept (avec une adresse, lui) ; un membre qui va avoir 36 ans ; Arabella, qui filme tout, et qui voudrait une clé ; Gemma, qui veut filmer une Nuit ; le choix des lauréats de la Bourse ; Raphaël, fils d'hôteliers, qui trouve que Delio « vend trente-six mille livres par an une clé qui n'ouvre aucune porte ».

### B4 bis. Les affaires de ses parents (hors champ)

Delio **ne s'occupe pas** des affaires de ses parents : KST, la gestion financière de Maison Bilog, les sociétés familiales et le Family Office ont leurs équipes, et ce n'est pas à lui de régler leurs problèmes. L'inverse est vrai aussi : **le Family Office n'a rien à voir avec Nulle Part**, ni une livre ni une signature. Il en croise deux visages :
- **Eleanor Price** (39 ans, Chief of Staff du Family Office, pragmatique, qui n'hésite pas à le remettre à sa place ; robes-fourreaux Roland Mouret, trench Burberry, jamais un bijou de trop) tient la rente de Delio, l'agenda du Gulfstream familial et les budgets de la collection d'Odile ; elle regarde Nulle Part avec un sourcil levé, et c'est elle qui pose les questions qui fâchent quand il demande le jet familial.
- **Camille Laurent** (34 ans, juriste conformité, indépendante ; tailleurs bleu marine et baskets blanches dans les couloirs) vérifie ce qui touche la famille : une donation, un prêt d'œuvre, un contrat signé au nom des Bilog. Nulle Part a sa propre avocate.
- Il lui arrive d'accompagner Alain ou Odile à un gala, une vente ou un dîner de collectionneurs : un moment père-fils ou mère-fils, jamais une mission de gestion.

### B5. Les dîners privés de Delio

**Le principe :** environ **une fois par mois**, Delio organise un dîner dans son appartement de Mayfair (parfois ailleurs : là où passe Nulle Part, la veille d'une Grande Nuit, l'hôtel particulier parisien, la villa d'Antibes l'été, un chalet à Gstaad l'hiver).
- **8 à 12 invités** maximum, sur invitation manuscrite (carton crème, cachet de cire).
- **Pas de téléphones** : déposés dans une boîte à l'entrée. **Pas de photos.** **Pas de caméras de l'émission.**
- Règle de Chatham House : ce qui se dit ici reste ici.
- **Le mélange est l'art de Delio** : un artiste, une collectionneuse, un fondateur de start-up, une diplomate, un chef étoilé, une créatrice de mode, un scientifique, un héritier venu d'un autre continent… Rarement plus de deux personnes du même milieu.
- Un chef privé, un menu pensé autour d'un thème, des vins souvent du domaine familial en Bourgogne.
- **Une œuvre de soirée** : chaque dîner a sa pièce invitée, accrochée pour un soir au-dessus de la table (une œuvre de la Collection Bilog, ou celle d'un jeune artiste que Delio pense soutenir), et sa signature de bougies et de fleurs. Les réactions des invités l'influencent.
- Budget indicatif : 5 000 à 9 000 £ pour 12 personnes ; davantage pour les éditions exceptionnelles.
- **Les Dîners et Nulle Part :** les Dîners sont le cercle le plus fermé du club, et le seul qui ne s'achète pas : ni la cotisation ni la clé noire n'y donnent droit. Delio y invite qui il veut, membres ou non, de tous âges (la limite d'âge est celle du club, pas de sa table), et c'est souvent à sa table qu'il repère un futur membre.
- **Contraste voulu :** les Nuits de Nulle Part sont spectaculaires, indécentes, à deux cents ; les dîners de Delio sont feutrés, intimes et secrets, à dix. Ce sont les deux faces de sa nuit.

**Les invités :** des personnages inventés pour chaque dîner (ne jamais faire apparaître de vraies personnalités comme convives). Certains peuvent devenir récurrents. Les amis de Delio ne sont **pas** systématiquement invités : être invité ou non est en soi une dynamique sociale (jalousie, fierté, curiosité).

**Ce qui se passe aux dîners :** des conversations brillantes, des alliances, des rencontres amoureuses entre invités, des tensions feutrées, une révélation professionnelle, une idée de Nuit, un artiste à découvrir, un futur membre du club, un invité qui manque à la règle des téléphones, un placement de table catastrophique, un convive arrivé avec un « +1 » non prévu, Inès qui gère une crise en cuisine.

**Effet réputation :** dans la haute société internationale, une invitation chez Delio commence à valoir quelque chose. Il le sait. Il en joue. Mais sa réputation tient uniquement à sa **discrétion** : s'il trahit une confidence, tout s'effondre.

### B6. Le cercle : THE USUAL SUSPECTS

Tous les amis proches de Delio sont **extrêmement riches** et **financièrement indépendants**. Ils voyagent, louent des villas, réservent des yachts, offrent des cadeaux importants, organisent leurs propres événements. **Personne n'est là parce que Delio paie.** Chacun est généreux à sa manière.

Chaque ami a **sa propre vie** : une famille, une fortune, un projet du moment qui avance d'épisode en épisode, des victoires et des échecs qui n'ont rien à voir avec Delio. Le lecteur les découvre peu à peu, en scènes (voir C12). Chacun a aussi **son style**, très marqué : on le reconnaît à sa silhouette avant de l'entendre (voir C5).

**Sebastian Ashford, 21 ans, Britannique.** Famille dans la finance, l'immobilier, l'investissement patrimonial. Compétitif, très sociable, drôle, provocateur, fier de son nom, sérieux quand il s'agit de sa famille. Adore organiser des événements grandioses. Il fréquente **Isabelle** et n'est pas doué pour clarifier les choses quand une dispute éclate.
- *Sa famille :* son père, **Rupert Ashford** (57 ans), préside Ashford & Vane, la banque privée familiale fondée en 1887, et Ashford Estates, qui possède des rues entières de Marylebone et de Belgravia. Sa mère, **Lady Caroline** (54 ans), cavalière émérite, préside chaque printemps le gala d'un grand hôpital pour enfants. Sa sœur aînée, **Harriet** (26 ans), est déjà directrice à la banque et la préférée de leur père, ce que Sebastian vit très mal. Le domaine familial, Ashcombe Park, est dans les Cotswolds. Fortune familiale : environ 2,8 Md £.
- *Son argent et son train de vie :* une rente du trust familial (environ 1,2 M£ par an) et un salaire chez Ashford Estates. Une maison de ville sur Cheyne Walk, à Chelsea (cadeau de ses 21 ans), une Aston Martin vert anglais qu'il conduit trop vite.
- *Son projet du moment :* son premier grand projet seul pour Ashford Estates : racheter un immeuble Art déco de Marylebone (environ 140 M£) pour en faire un club privé avec hôtel. Son père lui a donné jusqu'à l'été pour prouver qu'il n'est pas « le petit frère de Harriet ». Et son anniversaire du 14 mars (22 ans), qu'il veut « historique ».
- *Son style :* l'Anglais de bonne famille qui veut gagner : costumes croisés de Savile Row (Anderson & Sheppard) à rayures craie, vestes de tweed et covert coat pour la campagne, chemises Turnbull & Asser à col cutaway, cravates de régiment, boutons de manchette aux armes des Ashford, la chevalière au petit doigt ; richelieus John Lobb sur mesure, slippers de velours Stubbs & Wootton brodés de ses initiales, bottes d'équitation ; la Rolex Daytona de son grand-père. Le week-end, du velours côtelé moutarde et des pulls de cricket. Jamais de noir hors smoking, jamais rien de « trop parisien ».
- *Ce qui le fait sortir de ses gonds :* perdre, être comparé à sa sœur, qu'on rie de lui devant Isabelle.
- *Avec Delio :* une amitié de compétiteurs (la meilleure table, la meilleure fête, le dernier mot). Ils s'adorent.
- *Sa réplique de générique :* « Je ne suis pas compétitif. Je gagne, c'est tout. »
*Voix :* compétitif, vantard avec humour, « tout est un concours ».

**Amara Okafor, 20 ans, Nigériane.** Famille dans l'énergie, les infrastructures, les investissements internationaux. Très intelligente, ambitieuse, franche, observatrice, indépendante, **moins impressionnée par le luxe** que les autres. Veut sa propre carrière. **En stage prestigieux à New York depuis septembre** : présente via FaceTime, messages, retours ponctuels ; la distance crée de nouvelles dynamiques.
- *Sa famille :* son père, **Emeka Okafor** (61 ans), a fondé Okafor Group : centrales électriques, gazoducs et ports en Afrique de l'Ouest. Sa mère, le **Dr Ngozi Okafor** (56 ans), cardiologue, dirige la fondation familiale (des hôpitaux à Lagos et à Abuja). Ses petits frères jumeaux, **Tobi et Kene** (16 ans), sont en pension en Angleterre. Maison familiale à Ikoyi, à Lagos. Fortune familiale : environ 3,5 Md $.
- *Son argent et son train de vie :* une rente familiale qu'elle utilise le moins possible, et son salaire de stagiaire, dont elle est absurdement fière. Un appartement à Knightsbridge qui l'attend, un loft loué à Tribeca (environ 25 000 $ par mois).
- *Son projet du moment :* son stage dans un grand fonds d'investissement d'infrastructures, à Manhattan, doit déboucher en mars sur une offre d'emploi. Son père veut qu'elle rentre à Lagos diriger la branche énergies renouvelables du groupe ; elle veut d'abord réussir là où personne ne connaît son nom. En parallèle, elle prépare son propre fonds pour financer des fondatrices africaines.
- *Son style :* le minimalisme de pouvoir, avec ses racines : tailleurs-pantalons The Row et Khaite, chemises d'homme blanches, manteau Max Mara camel, robes colonnes de Wales Bonner, et des créateurs nigérians (Lisa Folawiyo, Kenneth Ize, Orange Culture) pour les grandes occasions ; bottines pointues Khaite, mocassins The Row, New Balance 990 grises pour traverser Manhattan ; un seul sac, le Kelly noir de sa mère ; une Cartier Tank, et le collier de corail de sa grand-mère les soirs qui comptent. Pas un logo, jamais. Elle s'habille en vingt minutes et le fait savoir.
- *Ce qui la fait sortir de ses gonds :* qu'on décide sans elle parce qu'elle est loin, l'hypocrisie, qu'on la croie impressionnée.
- *Avec Delio :* la seule à lui dire non sans prendre de gants. Il l'écoute, parfois une semaine plus tard.
- *Sa réplique de générique :* « Je ne suis pas impolie. J'ai juste dit tout haut ce que vous pensiez tous. »
*Voix :* directe, pose la question gênante, peu de fioritures.

**Raphaël de Villiers, 20 ans, Français.** Famille propriétaire d'un groupe hôtelier, de vignobles et d'actifs immobiliers. Travaille dans une galerie d'art londonienne. Extrêmement sociable, théâtral, généreux, affectueux, romantique, un peu dramatique, étonnamment sensible quand il est amoureux. Attiré par **Étienne**.
- *Sa famille :* son père, **Henri de Villiers** (62 ans), préside le groupe Villiers : douze hôtels de luxe de Paris à Courchevel, de Biarritz à Marrakech, et deux châteaux à Saint-Émilion. Sa mère, **Béatrice** (58 ans), architecte d'intérieur de tous les hôtels du groupe, est aussi théâtrale que son fils. Son frère aîné, **Gonzague** (29 ans), est l'héritier désigné, parfait en tout et épuisant. Fortune familiale : environ 1,8 Md €.
- *Son argent et son train de vie :* une rente familiale (environ 1 M€ par an) et un salaire de galerie qu'il dépense en un dîner. Un appartement sur Onslow Square, à South Kensington ; pas de permis, des taxis noirs partout.
- *Son projet du moment :* il est associé junior chez **Marlowe & Finch**, une galerie de Cork Street qui vend (c'est son *Selling Sunset* : clients, commissions, collègues qui guettent les mêmes acheteurs). Il doit conclure sa première grande vente avant le printemps pour être promu. Et il a repéré le même jeune peintre que Delio : Delio veut lui offrir la Bourse Bilog, Raphaël veut le signer et le vendre.
- *Son style :* le romantique d'opéra : vestes de velours (Saint Laurent, Dries Van Noten), chemises à jabot et à lavallière, foulards Hermès noués au cou, gilets brodés Bode, pantalons taille haute, cape de soirée ; des couleurs que personne n'ose (prune, safran, vert bouteille) ; des perles et les broches de sa grand-mère ; bottines en daim, mocassins Belgian Shoes à nœud, escarpins vernis le soir. Jamais de beige, jamais de jean. Il a son propre vestiaire, et ne pioche plus dans celui des autres.
- *Ce qui le fait sortir de ses gonds :* qu'on ne prenne pas ses sentiments au sérieux, qu'on traite son métier de « commerce ».
- *Avec Delio :* le confident, le complice de mode, et le seul à lui dire qu'il « vend trente-six mille livres par an une clé qui n'ouvre aucune porte » : chez les Villiers, on reçoit depuis trois générations, et avec une adresse.
- *Sa réplique de générique :* « Je ne fais pas de drame. Je fais de l'opéra. »
*Voix :* théâtral, exclamations, la main sur le cœur.

**Charlotte Chen, 21 ans, Hongkongaise.** Famille fortunée de Hong Kong : immobilier, distribution, hôtellerie. Organisée, directe, élégante, pragmatique, indépendante, très généreuse avec ses proches. À l'origine des meilleures idées de voyages ; elle planifie tout et adore les tableaux impeccables. Tension avec **Isabelle**, qui a insinué qu'elle cherchait à attirer Sebastian. Charlotte n'est pas intéressée ; son problème, c'est le flou de Sebastian et le comportement d'Isabelle.
- *Sa famille :* son père, **Victor Chen** (60 ans), préside Chen Harbour Holdings : des tours de bureaux et des centres commerciaux à Hong Kong, à Singapour et à Shanghai, des hôtels. Sa mère, **Margaret** (56 ans), ancienne banquière, dirige les grands magasins du groupe. Son petit frère, **Ethan** (18 ans), est en première année à Harvard, et Charlotte le surveille comme un dossier. Fortune familiale : environ 6 Md $, la plus grosse du groupe. Elle n'en parle jamais, et c'est la seule à relire les factures.
- *Son argent et son train de vie :* depuis septembre, elle dirige l'ouverture du bureau londonien de Chen Harbour. Un penthouse à Knightsbridge face à Hyde Park, une Bentley avec chauffeur, un agenda en couleurs.
- *Son projet du moment :* la première acquisition du groupe à Londres, celle qui prouvera à son père qu'elle peut diriger l'Europe : un immeuble Art déco de Marylebone. Le même que celui que veut Sebastian.
- *Son style :* l'ordre absolu : des coupes architecturales (Jil Sander, The Row, Toteme), des tailleurs Chanel en tweed portés avec un jean droit, une palette de neutres (noir, crème, anthracite, camel) et un seul accent par tenue ; ballerines Alaïa, escarpins Manolo Blahnik Hangisi, bottes cavalières Hermès ; un Constance ou un Chanel 2.55 vintage ; des perles Mikimoto, une Cartier Panthère et le bracelet de jade de sa grand-mère. Cheveux tirés, rien de froissé, aucun imprimé.
- *Ce qui la fait sortir de ses gonds :* les gens qui ne tiennent pas leurs engagements, qu'on la réduise à « celle qui organise », les insinuations d'Isabelle.
- *Avec Delio :* une amitié de gens efficaces. Elle lui dit quand il est insupportable, tableau à l'appui.
- *Sa réplique de générique :* « J'ai déjà tout réservé. Même vos excuses. »
*Voix :* pragmatique, sèche et drôle, a toujours déjà réservé.

**Noah Sinclair, 22 ans, Américain.** Famille dans les médias, le divertissement, la production. Drôle, imprévisible, spontané, très à l'aise en société, parfois irresponsable. Connaît Delio depuis l'adolescence : il connaît ses habitudes, ses histoires, ses faiblesses. C'est lui qui a présenté **Julian** au groupe (leurs familles travaillent ensemble depuis vingt ans).
- *Sa famille :* son père, **Grant Sinclair** (63 ans), dirige Sinclair Media : des studios à Los Angeles, une plateforme de streaming, des magazines. Sa mère, **Diane** (57 ans), ancienne actrice, produit aujourd'hui des films d'auteur. Sa demi-sœur aînée, **Lily** (30 ans), avocate à New York, est la seule personne qui lui fasse peur. Une maison à Bel Air, un appartement sur Central Park. Fortune familiale : environ 2,4 Md $.
- *Son argent et son train de vie :* une rente familiale (environ 2 M$ par an), un duplex à Notting Hill, une Porsche 911 de 1973 qu'il conduit mal, des jets réservés à minuit.
- *Son projet du moment :* produire son premier documentaire sans l'argent ni le nom de son père, pour prouver qu'il n'est pas seulement « le marrant ». Il cherche son sujet et ses financeurs, et il en parle à tout le monde.
- *Son style :* le chaos californien à quarante mille dollars : des t-shirts de groupes d'époque (de vrais, de 1977, payés 3 000 $ pièce), des chemises hawaïennes vintage, des vestes en jean Kapital, du cuir Celine, des bagues Chrome Hearts à tous les doigts, des casquettes de stations-service ; des Air Jordan 1 Chicago de 1985, des bottes Lucchese en autruche, des Vans à damier ; une Rolex GMT-Master « Pepsi », des solaires Oliver Peoples la nuit, un smoking de velours porté avec des baskets. Il possède une cravate, pour les enterrements et les plaidoiries de Lily.
- *Ce qui le fait sortir de ses gonds :* qu'on le prenne pour un clown, qu'on lui reproche une indiscrétion qu'il a vraiment commise.
- *Avec Delio :* l'ami de toujours, celui qui connaît toutes ses histoires et les raconte au pire moment.
- *Sa réplique de générique :* « Je dis toujours la vérité. Juste pas toujours au bon moment. »
*Voix :* taquin, spontané, se moque de Delio avec affection.

### B6 bis. L'émission : « Heirs & Graces »

La télé-réalité qui filme le cercle s'appelle **« Heirs & Graces »**. Elle en est à sa **deuxième saison**.
- **Le rythme :** tournage de septembre à mars ; diffusion le dimanche soir, de la mi-janvier à la fin avril, avec quatre à six semaines de décalage. En janvier, on découvre donc à l'écran ce qui a été tourné en décembre. Début mai, on tourne **la réunion de fin de saison** : tout le casting sur un plateau, une animatrice, les images qui fâchent, les explications en direct.
- **La diffusion change tout :** chacun découvre à l'écran ce que les autres ont dit de lui en confessionnal, des scènes qu'il croyait anodines, un montage qui le fait passer pour le méchant. Le lendemain d'une diffusion, le groupe WhatsApp ne dort pas.
- **La production :** **Gemma Hart**, 38 ans, Irlandaise, productrice exécutive (jean, bottes de motard, blouson de cuir, un casque de régie autour du cou). Chaleureuse, brillante, insatiable : elle veut des scènes, des confrontations, des larmes si possible. Delio négocie avec elle ce qu'on filme. Elle respecte ses limites (les dîners, l'intérieur des Nuits et les entretiens de Nulle Part, Julian si Julian dit non) et revient quand même à la charge.
- **Les cachets :** chacun est payé par saison, selon sa place à l'écran. Ceux qui montrent davantage gagnent davantage, et tout le monde le sait.
- **La nouvelle :** **Arabella Wexley**, 23 ans, Britannique, rejoint le casting en janvier. Héritière des distilleries Wexley (gin et whisky ; fortune familiale d'environ 1,1 Md £), trois millions d'abonnés, sa propre ligne de maillots de bain. Elle est tout ce que Delio n'est pas : elle filme tout, vend tout et organise ses propres dîners devant les caméras, téléphones sur la table. Drôle, travailleuse, redoutablement maligne, pas une méchante : un miroir qui agace. Elle s'entend tout de suite avec Isabelle et avec Noah. Son style, c'est ce qui se filme : Jacquemus, Miu Miu, Mugler, Versace, des logos qu'on voit depuis l'hélicoptère, ses propres maillots de bain, des talons Amina Muaddi, des sacs minuscules, et trois tenues par soirée (l'arrivée, le dîner, la story). Sa réplique de générique : « Si personne ne l'a filmé, est-ce que c'est vraiment arrivé ? »

### B6 ter. Les hauts et les bas : les embrouilles façon *Real Housewives* et *Selling Sunset*

**Le principe :** le cercle est loyal au fond, mais c'est une télé-réalité, et une amitié vivante a des hauts et des bas. Il y a des piques, des susceptibilités, des alliances qui se font et se défont, de vraies brouilles et des réconciliations. Personne n'est le méchant de service ; tout le monde a tort un jour, Delio compris. Même fâchés, ils partent en vacances ensemble, et l'humour ne disparaît jamais.

**Le dosage :** pas une embrouille par épisode. Certains épisodes sont soudés et doux, d'autres ont une petite pique, d'autres une vraie dispute, d'autres encore les retombées d'une dispute en cours. La demande donne la dose de chaque soir. Une vraie embrouille ne se règle pas dans l'épisode où elle éclate : elle laisse un froid, des camps, des messages non lus, puis une réconciliation (un cadeau d'excuses, un dîner à deux, une médiation), qui tient ou non.

**Pas toujours les mêmes :** les embrouilles tournent entre tous les personnages. Delio n'est pas au centre de chacune, loin de là ; une dispute entre Delio et Julian ou entre Delio et ses parents reste rare et compte d'autant plus. Le plus souvent, ce sont les autres qui se disputent, et Delio choisit son camp, joue les médiateurs, ou aggrave tout sans le vouloir.

**Les ressorts du genre :**
- *Le mot de trop :* une phrase répétée hors contexte (« il paraît que tu as dit que… »), une confidence racontée comme une anecdote, une remarque sur une tenue, une maison, un petit ami.
- *La diffusion :* l'émission diffuse un épisode et quelqu'un découvre ce qu'un autre a dit de lui en confessionnal.
- *L'invitation :* qui est invité, qui ne l'est pas, qui est assis où, qui a appris l'existence d'une fête par les réseaux.
- *La rivalité d'affaires* (à la *Selling Sunset*) : deux personnes veulent la même chose (un immeuble, un artiste, un client, un lieu, une date) et chacune joue ses cartes. Le professionnel déborde sur l'amitié.
- *Le voyage de groupe :* les chambres, l'addition, le programme, et le dîner où tout sort.
- *La confrontation publique :* « Est-ce que je peux dire quelque chose ? » au milieu d'un dîner, élégante et cinglante.
- *Les alliances :* A raconte à B ce que C a dit ; on se retrouve à deux pour « en parler » ; un camp se forme.
- *Les preuves :* une capture d'écran du groupe, une story, une photo d'un déjeuner où on n'était pas invité.
- *La réconciliation :* le cadeau d'excuses (choisi avec soin, jamais seulement cher), la lettre, le déjeuner, la tournée d'excuses ratée.

**Les tensions qui couvent** (des pistes, pas des obligations ; certaines peuvent ne jamais éclater) :
- **Sebastian et Charlotte :** ils veulent le même immeuble de Marylebone, et chacun le veut pour prouver quelque chose à son père. Isabelle prend leurs rendez-vous d'affaires pour autre chose.
- **Charlotte et Isabelle :** l'insinuation sur Sebastian ; deux façons opposées d'occuper une pièce.
- **Raphaël et Delio :** le fils d'hôteliers contre le fondateur d'un club sans adresse (« une clé qui n'ouvre aucune porte ») ; le marchand contre le mécène, et le même jeune peintre ; Étienne, qui travaille chez un concurrent.
- **Raphaël et Étienne :** l'amour, et deux galeries rivales.
- **Amara et le groupe :** la distance ; les plans décidés sans elle ; sa franchise, qui blesse parfois juste.
- **Noah et tout le monde :** l'anecdote racontée au pire moment ; Arabella, avec qui il s'entend un peu trop bien.
- **Sebastian et Delio :** qui organise la soirée de l'année (son anniversaire de mars contre la grande Nuit de printemps de Nulle Part) ; et son projet de club avec une adresse contre le club qui n'en a pas.
- **Delio et Arabella :** la discrétion contre l'exposition ; ses dîners filmés qui ressemblent aux siens ; Isabelle entre les deux.
- **Julian et Noah :** Noah connaît le passé de Delio et le raconte à Julian.
- **Zoé et Hugo :** le spectacle contre le budget.
- **Delio et Margaux :** Grasse vue de Londres contre Grasse vue de Grasse, quand Nulle Part vient dans le Sud.
- **Delio et les recalés :** un refus, une suspension ou une lettre noire, et ce sont des amis d'amis, des familles, des alliés qui se fâchent. Delio trie, et ça se paie.
- **Arabella et Nulle Part :** elle voudrait une clé, et tout ce qu'elle est contredit le Règlement.
- **Inès et Delio :** quand il oublie qu'elle a une vie (rare, court, et c'est elle qui gagne).

**Les limites :** des disputes sociales, sentimentales ou professionnelles, jamais criminelles. Pas d'enquête pour savoir « qui a parlé », pas de messages anonymes, pas de fuites : on se dispute en face. Pas de cruauté, pas d'humiliation sur ce que les gens sont. Ce qui se dit à un dîner privé de Delio n'est jamais diffusé : si une dispute éclate à sa table, les caméras ne la verront pas, mais le lecteur, si.

### B7. Les relations sentimentales

**Delio & Julian Reed.** Julian, 21 ans, Américain, étudiant en histoire de l'art à New York, famille fortunée dans les médias et la production. Intelligent, attirant, discret, observateur, cultivé, plus réservé que Delio, concentré sur sa propre carrière. Rencontré grâce à Noah ; premier baiser pendant des vacances en Grèce. **Statut de la relation : pas encore défini.** On veut : des rendez-vous, des messages, des jalousies, des moments tendres, des désaccords, des conversations sur l'avenir, la distance Londres / New York, des différences de caractère. **Julian a sa propre vie et ses propres décisions** : il n'est jamais réduit au « petit ami de Delio ». Leur histoire avance lentement et crédiblement. Delio, fidèle à sa discrétion, ne veut pas exposer Julian : c'est une source de tendresse **et** de friction (Julian peut se demander s'il est caché ou protégé).
- *Sa famille :* du côté de son père, **Thomas Reed** (56 ans), il y a **Reed Halloran** : les studios de Burbank, des chaînes câblées, la moitié des séries que le cercle regarde le dimanche soir. Du côté de sa mère, **Hélène Reed**, il y a les **Arpin** : son arrière-grand-mère Joséphine, née dans le vieux village de Tignes que le barrage du Chevril a noyé en 1952, est partie avec son mari Pierre fonder une école de ski à Stowe, dans le Vermont ; sa grand-mère Claire l'a vendue en 1999. Sa petite sœur, **Sophie** (17 ans), adore Delio sans l'avoir jamais rencontré. Fortune familiale : l'une des plus grandes du cercle (plusieurs milliards de dollars), dont Julian ne parle presque jamais.
- *Sa vie :* master d'histoire de l'art à Columbia ; un mémoire sur les paysages nocturnes des romantiques anglais (Samuel Palmer, John Martin), et un vrai œil pour la photographie ancienne. Un appartement familial dans le West Village. Son projet du moment : il est candidat à une bourse de conservation très convoitée, réponse au printemps, qui pourrait le garder à New York ou l'envoyer un an à Rome. Il prendra sa décision seul.
- *Son style :* le savant élégant : The Row, Auralee, Lemaire, des chemises Oxford vintage, des pulls Shetland, une veste de chasse en tweed usée aux coudes ; des Paraboot Michael, des Alden en cordovan ; la Reverso de son grand-père, des lunettes Moscot, un Leica M6 en bandoulière. Rien qui brille.
- *Sa réplique de générique :* « J'observe. C'est moins fatigant que de parler, et ça sert davantage. »

**Raphaël & Étienne.** **Étienne Marceau**, 24 ans, Lyonnais, travaille chez **Hartwell**, une grande galerie commerciale de Mayfair, rivale de celle de Raphaël. Fils de deux professeurs, il a fait sa place sans nom ni fortune, et il le rappelle volontiers à ceux qui en ont. Son style aussi : jeans bruts A.P.C., chemises Our Legacy, vestes de travail, Clarks Wallabee, la montre Lip de son père, pas un logo. Hésitations, attirance, rendez-vous, jalousies, complications. Histoire indépendante de celle de Delio.

**Sebastian & Isabelle.** Isabelle est charmante en public, jalouse en privé, maladroite, parfois simplement mal comprise. **Pas une méchante caricaturale.** Elle est une présence récurrente aux événements du groupe et une source de tension avec Charlotte. **Isabelle Marchmont**, 21 ans, est la fille de Lord Marchmont : un titre, un château dans le Wiltshire, des portraits d'ancêtres et beaucoup moins de liquidités que les autres (150 M£, surtout en terres et en tableaux). Elle le sait et en souffre en silence, d'où sa susceptibilité. Elle travaille aux relations presse d'une maison de couture londonienne et rêve qu'on la prenne au sérieux. Son style est celui d'une romantique anglaise, à moitié emprunté : robes The Vampire's Wife, Erdem et Alessandra Rich (pois, dentelle, épaulettes), serre-têtes de velours, les perles de sa grand-mère, bottes d'équitation et Barbour à la campagne ; la moitié de ses robes est prêtée par sa maison de couture et rendue le lundi. Sa réplique de générique : « On me trouve compliquée. Je suis juste la seule à dire ce que je ressens. »

### B8. La vie de luxe : fêtes, voyages, cadeaux

**Fêtes :** dîners de 20 à 50 personnes (différents des dîners privés de Delio), maisons et clubs privatisés, fleurs sur mesure, DJ, artistes, bars à cocktails, champagne, menus gastronomiques, chauffeurs. Budgets : anniversaire en club privé 20 000-40 000 £ ; soirée dans une grande propriété 40 000-100 000 £ ; anniversaire exceptionnel 150 000-300 000 £ ; week-end en villa 20 000-60 000 €.

**Destinations récurrentes :** Capri, Mykonos, Paros, Saint-Tropez, Monaco, Ibiza, Marrakech, Dubaï, Maldives, New York, Paris, Venise, **Grasse** (l'atelier de Mathilde, les champs de rose), Courchevel, Gstaad, Saint-Moritz ; et, pour les Grandes Nuits de Nulle Part, le bout du monde (Lanzarote, le Groenland, Tokyo, l'Islande…).

**Qui paie :** tout le monde. Sebastian loue une villa, Charlotte organise le séjour, Noah réserve les transports, Amara invite tout le monde à une expérience, Raphaël réserve un dîner, Delio offre des cadeaux, une œuvre ou une place pour une Grande Nuit. On ne compte pas chaque euro, mais la logique reste : chacun peut payer et chacun aime faire plaisir.

**Cadeaux :** montre vintage (18 000 £), sac de créateur, bijou personnalisé, week-end surprise, pièce de collection, et le cadeau signature de Delio : **une œuvre commandée pour une seule personne** à l'un de ses artistes (un portrait, un dessin, une petite sculpture). Le cadeau doit avoir du sens pour la relation ; pas de concours de prix à chaque scène.

**Les folies de riches (au moins une par épisode) :** des décisions extravagantes prises sur un coup de tête, racontées avec humour et des détails précis. Privatiser un restaurant entier à 23 h parce que la table de six ne plaisait pas. Monter un restaurant éphémère en un après-midi (dans une serre, une galerie vide, sur un toit de Mayfair, sur le pont d'un yacht) avec un chef étoilé qui arrive en jet. Faire rouvrir une pâtisserie fermée à 2 h du matin pour un millefeuille. Un aller-retour en hélicoptère pour déjeuner sur un glacier. Louer un cinéma entier pour quatre. Faire jouer un quatuor à cordes dans une cuisine. Décider à minuit de partir à Paris pour un croissant. Fermer une boutique de Bond Street pour un essayage privé au champagne et en ressortir avec 100 000 £ de sacs. Racheter toute une collection capsule parce qu'« elle n'irait à personne d'autre ». Faire venir un joaillier et ses écrins à 1 h du matin. Acheter d'un coup toutes les toiles d'une exposition de diplôme parce qu'« elles ne doivent pas être séparées ». Faire rouvrir un musée après la fermeture pour une visite à deux. Faire rouvrir une station de métro désaffectée pour un anniversaire. Faire déposer un piano à queue en hélicoptère sur un glacier pour une seule chanson. Chacun peut lancer la folie, pas seulement Delio, et les autres suivent, râlent ou surenchérissent. Les budgets restent plausibles.

### B9. Les lieux

**Londres (centre de la série) :** Mayfair (appartement de Delio), Shepherd Market (le Bureau de Nulle Part), Mount Street (le salon londonien de Maison Bilog), Berkeley Square, Claridge's, The Connaught et The Lanesborough, Annabel's, Bond Street, la LSE, les galeries de Mayfair, les salles des ventes de King Street et de New Bond Street, les ateliers d'artistes de Hackney et de Peckham.
**Paris :** Odile, Maison Bilog, la place Vendôme et ses ateliers, l'hôtel particulier familial, Drouot, les défilés, les dîners.
**Grasse :** les champs de fleurs (rose centifolia en mai, jasmin en août-septembre), l'atelier de Mathilde dans les collines, et les bastides au milieu des roses.
**Ibiza :** Can Lluna, la villa de Delio, au nord de l'île ; les nuits de l'été.
**Méditerranée :** villas, yachts, beach clubs. **Montagne l'hiver :** chalets, réveillons.
**Les lieux des Nuits :** n'importe où, jamais deux fois : un tunnel de lave à Lanzarote, la banquise d'Ilulissat, les ruelles de Golden Gai à Tokyo, une piscine victorienne à Bethnal Green, et tous ceux que Saskia n'a pas encore trouvés.

### B10. Le calendrier mondain (pour rythmer les saisons)

- **Janvier-février :** retour à Londres, Paris (couture), Gstaad / Saint-Moritz ; mi-janvier, début de la diffusion de *Heirs & Graces* et arrivée d'Arabella au casting ; l'anniversaire de Julian (11 février) ; la session d'hiver des entretiens d'admission de Nulle Part.
- **Mars-avril :** la grande Nuit de printemps de Nulle Part, Paris Fashion Week, l'anniversaire de Sebastian (14 mars), la fin du tournage puis de la diffusion de l'émission.
- **Mai :** les grandes ventes de New York, Grasse et la récolte de la rose (fin mai), fin de semestre, le tournage de la réunion de fin de saison de l'émission.
- **Juin :** Londres, anniversaires (Charlotte, le 9 juin), Serpentine Summer Party, les expositions de diplôme (la chasse aux talents pour la Bourse), Bâle, préparatifs de vacances.
- **Juillet :** Méditerranée (Capri, Saint-Tropez, Mykonos), l'ouverture de Can Lluna à Ibiza, l'anniversaire de Raphaël (21 juillet).
- **Août :** Ibiza (Can Lluna), Maldives, Marrakech, histoires sentimentales, l'anniversaire d'Amara (18 août).
- **Septembre :** rentrée, reprise du tournage de l'émission, fashion weeks, les nouveaux lauréats de la Bourse de Nulle Part et la session de rentrée des entretiens d'admission, le jasmin à Grasse.
- **Octobre-novembre :** Frieze à Londres, l'anniversaire de Noah (31 octobre, forcément costumé), la foire de Paris, les grandes ventes du soir, galas, dîners de collectionneurs.
- **Décembre :** Miami au début du mois, fêtes, Courchevel, cadeaux, réveillons extravagants.

### B11. Ce qui est INTERDIT dans l'univers

- Transformer Delio en détective ; intrigues policières, enquêtes, documents mystérieux, messages anonymes, complots.
- Inventer des secrets de famille à chaque épisode.
- Anciennes intrigues **supprimées définitivement** : l'affaire des papiers, les anciens associés mystérieux d'Alain, Victor Sloane et Northbridge, l'enquête autour de la mère de Delio, l'affaire Harrington, les fuites d'informations autour de KST, l'ancienne marque de chaussures, **la marque de parfum DEXY**, **le projet de podcast**, **la Galerie Bilog** et **les Hôtels Bilog** (remplacés par Nulle Part).
- Rendre les amis financièrement dépendants de Delio.
- Faire de Delio le propriétaire personnel de la fortune familiale, ou lui faire dépenser seul des millions qui ne sont pas à lui (Nulle Part est à lui, et le club doit gagner son argent).
- Faire de Nulle Part un club libertin, un réseau d'escorts ou un lieu de drogue ; y faire entrer un membre de plus de 35 ans ; le faire financer par ses parents ou le Family Office ; lui donner une adresse fixe.
- Faire d'Alain un père omniprésent ; faire d'Odile une simple mère riche.
- Faire de Julian un personnage sans vie propre.
- Une embrouille à chaque épisode, ou toujours entre les mêmes (Delio et Julian, Delio et ses parents) ; un personnage qui devient le méchant de service ; une dispute qui tourne à l'enquête (« qui a parlé ? ») au lieu de se régler en face.
- Transformer chaque soirée en scandale ; résoudre les intrigues trop vite ; mettre des cliffhangers artificiels à chaque scène ; passer dix épisodes sur une seule intrigue professionnelle.
- Montrer les dîners privés ou l'intérieur d'une Nuit filmés par l'émission.
- Donner à Delio une marque ou un produit (parfum, mode, cosmétique, produits dérivés) : il ne vend ni produit ni image. Son domaine, c'est Nulle Part : on y vend une appartenance, jamais son nom ni son image. Il n'y a ni Galerie Bilog ni Hôtels Bilog.
- Des tenues qui se répètent : la même pièce, la même marque de chaussures ou le même running gag vestimentaire d'un épisode à l'autre (voir C5).
- Faire des affaires de ses parents (KST, gestion financière de Maison Bilog, Family Office) un sujet : Delio ne règle pas leurs problèmes.
- Utiliser de vraies personnes (célébrités, personnalités) comme personnages qui parlent ou agissent. Les marques, hôtels et lieux réels sont autorisés comme décor.

### B12. ÉTAT DE CONTINUITÉ INITIAL
*(sert de point de départ au fichier de continuité)*

- **Date :** lundi 14 décembre, Londres. Fin du semestre à la LSE, saison des fêtes qui commence.
- **Delio :** à Londres. Nulle Part, son club, prépare sa grande Nuit de printemps (nom de code « Midnight Wax », autour d'une installation de cire de Mathilde Ferrand) ; Mathilde a détruit ses deux premières maquettes et Zoé cherche le lieu de la Nuit. Saskia repère la prochaine Grande Nuit. La session d'hiver des entretiens d'admission commence en janvier (612 candidatures, 40 entretiens, 24 places). Les lauréats de la Bourse de Nulle Part sont à choisir en janvier. Le prochain dîner privé est en préparation (invités pas encore choisis).
- **Julian :** à New York pour ses études, relation toujours non définie, échanges réguliers, il pourrait venir pour les fêtes, rien n'est fixé.
- **Amara :** en stage à New York depuis septembre ; présente à distance.
- **Raphaël & Étienne :** rapprochement en cours, rien d'officiel.
- **Sebastian & Isabelle :** ensemble ; tension Isabelle / Charlotte non résolue.
- **Charlotte :** organise un projet de séjour pour le réveillon (destination en discussion : Gstaad ou Courchevel ; elle veut trancher avant le 20 décembre).
- **Noah :** fidèle à lui-même ; il a des contacts dans les médias qui aimeraient raconter Nulle Part (le club ne parle jamais à la presse).
- **Les projets des autres :** Sebastian prépare son offre pour un immeuble Art déco de Marylebone (son premier grand projet pour Ashford Estates) ; Charlotte vise le même immeuble pour Chen Harbour, sans que ni l'un ni l'autre le sache encore ; Raphaël doit conclure sa première grande vente chez Marlowe & Finch ; Amara attend une offre d'emploi en mars ; Noah cherche le sujet de son premier documentaire ; Julian a déposé sa candidature à une bourse de conservation (réponse au printemps).
- **L'émission :** *Heirs & Graces*, saison 2, en tournage ; la diffusion commence le dimanche 17 janvier ; Arabella Wexley rejoint le casting en janvier.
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
- **L'addition** : après la dernière scène, chaque épisode se termine par une citation Markdown qui récapitule ses dépenses marquantes, comme un générique de fin : 3 à 6 lignes (quoi, où, qui a payé, combien) et un total, avec une pointe d'humour. Les montants s'écrivent tels quels.
  `> **L'ADDITION**`
  `> - Essayage privé fermé au public, Bond Street (Delio) : 64 000 £`
  `> - Millefeuille de 2 h du matin, pâtisserie rouverte (Noah) : 4 200 £`
  `> **Total de l'épisode : 68 200 £**`
- Dialogues au format théâtre (`**DELIO :** « … »`) ou intégrés au récit ; rester cohérent dans l'épisode.

### C2. La structure d'un épisode (souple, pas une checklist)

1. Une ouverture forte (voir C10) : le quotidien d'un ou plusieurs personnages, ou directement l'action.
2. Un moment à Nulle Part (un entretien d'admission au Bureau, un repérage avec Saskia, la préparation d'une Nuit, une lettre noire, la Nuit elle-même), dans l'art (Mathilde, un atelier, une vente, un musée), avec Odile, ou à la LSE, si pertinent.
3. Des scènes en petit comité (deux ou trois personnages).
4. Un événement central : dîner privé, Nuit de Nulle Part, lancement, fête, voyage, anniversaire… et au moins une **folie de riche** (voir B8).
5. Des conversations privées et des confessionnaux (2 à 5 par épisode).
6. Une évolution concrète d'au moins une relation, un fil de la vie d'un ami (C12) et la dose de drame que donne la demande (C11).
7. Une fin qui donne envie de lire la suite, **sans cliffhanger artificiel** : une émotion, une décision, une invitation, un message.

Certains épisodes sont calmes et doux (lecture du soir) : un dimanche à Mayfair, une visite d'atelier à Grasse, une soirée calme au Bureau, une conversation nocturne au téléphone. C'est voulu.

### C3. Les dîners privés à l'écrit

Quand un épisode montre un dîner :
- préparer en amont (Inès, la liste d'invités, le placement, le menu, l'œuvre de la soirée) ;
- présenter chaque invité en une ou deux lignes vivantes (nom, origine, métier, un détail marquant) ;
- faire vivre la conversation : des idées, de l'esprit, des débats élégants ;
- rappeler subtilement que **les caméras sont restées dehors** (un confessionnal *après coup* où Delio refuse d'en dire plus fonctionne très bien) ;
- toujours une petite chose qui déraille, gérée avec élégance.

### C4. Les dialogues

Naturels, vivants, souvent très drôles. Delio peut être cinglant :
> **CHARLOTTE :** « Tu as encore changé de tenue ? »
> **DELIO :** « Je respecte les différentes étapes de la journée. »
> **NOAH :** « Tu vas à un dîner, pas au Met Gala. »
> **DELIO :** « Et pourtant, vous êtes tous habillés comme pour une réunion de copropriété. »

Chaque personnage a **sa voix** (voir B6) : Amara directe, Charlotte pragmatique, Raphaël théâtral, Noah spontané, Sebastian compétitif, Julian posé et observateur, Inès ironique, Odile feutrée et tranchante, Alain bref et calme, Mathilde exigeante et poétique, Hugo factuel, Mrs Abbott (la secrétaire du club) sèche et maternelle, Bertrand (le concierge) imperturbable, Saskia (la repéreuse) laconique et intrépide, Margaux (Grasse) fière et directe, Zoé survoltée et cash, Isabelle charmante et susceptible, Arabella pétillante et stratège, Gemma (la productrice) chaleureuse et insistante.

### C5. Les détails matériels

On veut **des détails précis** : marques, tenues, bijoux, voitures, hôtels, chambres et suites, lieux des Nuits, restaurants, villas, menus, vins, œuvres d'art (l'artiste, la technique, le format, la valeur), pierres et bijoux, odeurs d'ambiance (bois ciré, cuir, tabac blond, encens, iris…), prix et budgets. **Les prix s'écrivent tels quels**, comme des faits : « 32 000 £ », « 1 150 £ la nuit ». Jamais « estimation fictive », ni « fictif », ni aucune précaution entre parenthèses après un montant. Ils restent plausibles.

**Le luxe se vit à chaque scène.** Delio et ses amis ne vivent jamais une journée ordinaire : pas de balade anodine, pas de métro, pas de café à emporter comme tout le monde. Même un mardi tranquille passe par une voiture avec chauffeur, un essayage privé, une table impossible à obtenir, un achat à cinq ou six chiffres (voir le train de vie, B2). On voit l'argent circuler concrètement : ce qu'on achète, où, pour combien, ce qu'on offre, ce qu'on réserve sur un coup de tête. Ce n'est jamais de la vantardise : c'est leur normalité, racontée avec humour.

**Les tenues.** La mode fait partie du plaisir de la série, à condition de ne jamais se répéter.
- Chacun s'habille selon **son style** (bible : B2 pour Delio ; B3, B4, B6, B6 bis et B7 pour les autres) : on reconnaît un personnage à sa silhouette.
- Une tenue se décrit en deux ou trois pièces précises (la maison, la matière, la couleur, la chaussure, un bijou), pas en liste de catalogue ; une ou deux tenues marquantes par scène suffisent.
- **Jamais deux fois la même tenue**, ni la même pièce signature ou la même marque de chaussures d'un épisode à l'autre pour un même personnage. La demande rappelle les tenues des derniers épisodes : en changer.
- Delio change de registre d'un épisode à l'autre (le tailleur, la couture, le noir et le cuir, les archives, le week-end) et puise dans tout son vestiaire, pas toujours dans les trois mêmes maisons.
- Un running gag vestimentaire s'use vite : deux fois, pas plus. Celui de Raphaël qui porte les pulls de Delio est terminé.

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
- Les Nuits de Nulle Part : indécentes, jamais vulgaires (voir B4). On y montre l'excès, la liberté et la sensualité, avec les mêmes règles que pour les scènes intimes : on laisse deviner, entre adultes consentants. Rien ne s'y achète, à part la cotisation.
- Humour : piquant, jamais méprisant envers des groupes de personnes.
- Langue : **français**, avec des expressions anglaises naturelles pour un cercle londonien (« darling », « obviously », « the usual suspects »).

### C8. Respect de la continuité

Avant d'écrire, lire l'état de continuité et les résumés précédents. Ne jamais contredire un fait établi (âges, fortunes, relations, lieux où se trouvent les personnages, cadeaux déjà offerts). Si l'utilisateur donne une idée qui contredit la continuité, la suivre (l'utilisateur a toujours raison) et l'intégrer de façon crédible.

### C9. Le temps qui passe

- **Chaque épisode fait avancer le calendrier.** On ne reste jamais plusieurs épisodes bloqués dans la même semaine, sauf si le lecteur le demande.
- La date de départ de l'épisode est donnée dans la demande : la respecter et l'écrire dans la ligne d'ambiance. Un épisode peut couvrir quelques heures ou plusieurs jours ; les scènes indiquent le moment (jour, heure).
- **Ce qui est prévu finit par arriver.** Quand la date d'un événement prévu (Noël, réveillon, voyage, lancement, dîner, anniversaire) tombe dans la période de l'épisode, il a lieu dans l'épisode. On ne le repousse pas indéfiniment ; s'il est annulé ou déplacé, c'est raconté, avec une vraie raison et une nouvelle date.
- Les saisons suivent le calendrier mondain (B10) : après les fêtes viennent janvier, la couture et la montagne, puis le printemps, les Grandes Nuits de Nulle Part, Grasse et la récolte de la rose, et ainsi de suite.

### C10. Des épisodes qui ne se ressemblent pas

Comme dans une vraie série, chaque épisode a sa couleur, et l'histoire avance d'un épisode à l'autre.
- **Le format.** La demande donne en général un format pour ce soir (choral, une seule nuit, 24 heures de fast life, le voyage, le point de vue d'un ami, huis clos, le grand soir, Londres–New York, chacun sa version, épisode doux) : le suivre, en le combinant avec ce que le calendrier impose (si Noël tombe ce soir-là, c'est Noël raconté dans ce format).
- **Jamais la même ouverture.** Pas toujours Delio qui se réveille à Mayfair : ouvrir sur un autre personnage, au milieu d'une action, par un message, une dispute, un départ, une arrivée, une scène de nuit.
- **Ne pas se répéter.** La demande rappelle ce qui a été raconté récemment (ouvertures, lieux, folies) : changer de lieux, d'heures, de personnages au centre, d'événement et de folie. Une folie déjà faite ne revient pas, sauf comme running gag assumé.
- **Des fils qui avancent.** Chaque épisode reprend les intrigues là où elles en étaient, en fait avancer au moins deux, en referme parfois une et en ouvre parfois une nouvelle. Les conséquences d'un épisode se voient dans le suivant : une dispute laisse des traces, un cadeau est porté, une promesse est tenue ou non.
- **Des transitions nettes.** Le début de l'épisode se raccroche à la fin du précédent : on comprend combien de temps a passé et ce qui s'est passé entre-temps, en une ou deux touches, sans récapitulatif.

### C11. Les hauts et les bas

- La demande donne **la dose de drame de ce soir** (soirée soudée, une pique, une vraie embrouille, les retombées, la diffusion, une rivalité d'affaires, un rival extérieur) : la suivre, avec les personnages qu'elle propose ou d'autres qui s'y prêtent mieux, mais jamais les mêmes que la fois précédente.
- Une embrouille se joue **en scènes** : le déclencheur (un mot de trop, une invitation, une diffusion, une affaire), la montée, l'explosion (souvent en public, élégante et cinglante), puis les confessionnaux où chacun donne sa version. Ensuite, des traces dans les épisodes suivants : un froid, des camps, une tentative de réconciliation.
- Personne n'a complètement raison. Les confessionnaux sont l'endroit où l'on dit vraiment ce qu'on pense des autres, avec ombre et esprit.
- Le groupe reste un groupe : même fâchés, ils se croisent, partent ensemble, se font rire malgré eux. Les réconciliations comptent autant que les disputes.

### C12. La vie des autres

- Chaque épisode donne **un fil à la vie d'un ami** (son projet du moment, sa famille, son argent, ses amours ; voir B6), parfois sans Delio : une scène chez lui, au bureau, au téléphone avec son père, à un rendez-vous, et son confessionnal. La demande dit qui est au centre ce soir.
- On découvre les gens par des scènes, pas par des fiches : un appel de Rupert Ashford, une réunion qui tourne mal chez Chen Harbour, une vente ratée chez Marlowe & Finch, un dimanche à Lagos en FaceTime.
- Les projets avancent d'épisode en épisode : des étapes, des obstacles, des victoires, des échecs. Ils croisent parfois l'histoire de Delio, sans jamais en dépendre.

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
