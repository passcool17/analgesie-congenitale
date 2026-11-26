# Comprendre l’ICD : insensibilité congénitale à la douleur

**Lien : https://passcool17.github.io/analgesie-congenitale/**

Application web mobile (PWA) en français pour les **familles et les proches** de personnes atteintes d’insensibilité congénitale à la douleur (ICD, ou analgésie congénitale). Ton sérieux mais chaleureux, sans sensationnalisme. **Aucun conseil médical personnalisé** : un rappel de consulter un spécialiste ou un centre de référence figure sur l’accueil, à la fin de chaque fiche et en bas de chaque page.

## État

Version **1.1.1** (26 nov. 2026 : cibles du lexique et des citations sans chevauchement). HTML, CSS et JavaScript simples, sans étape de build. Pensée pour le Samsung Galaxy S20 FE (412×915), installable, fonctionne hors ligne après la première visite. Mode sombre automatique.

## Fonctions

- **9 fiches** : Définition, Causes génétiques, Symptômes, Complications, Diagnostic, Prise en charge, Vivre avec, FAQ, Ressources. Chaque fiche a un « L’essentiel », des citations numérotées `[n]` dans le texte et une liste « Sources de cette fiche ».
- **Vivre avec** : 5 listes pratiques à cocher (chaque jour, chaleur et fièvre, école, sport, soins et urgence). Les cases restent sur l’appareil ; la liste « chaque jour » se remet à zéro chaque matin.
- **Recherche** dans les fiches, la FAQ, le lexique et les sources (sans tenir compte des accents), avec mots surlignés.
- **Lexique** de 29 termes (nociception, anhidrose, autosomique récessif…). Dans les fiches, la première occurrence de chaque terme est soulignée et ouvre sa définition.
- **Quiz** de 10 questions avec explication et sources après chaque réponse. Seul le meilleur score est gardé (`localStorage`).
- **Page Sources** : tableau de 16 sources (titre, organisation ou auteurs, année, type, sections qui l’utilisent, lien cliquable). Cartes empilées à 412 px, vrai tableau sur écran large. Les sections liées à chaque source sont calculées à partir des citations réelles.
- PWA : manifeste, icônes 192, 512 et maskable, service worker versionné (`VERSION` dans `js/app.js` **et** `sw.js`), hors ligne.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `styles.css` | Page et styles (jetons de couleur, espacement, clair et sombre). |
| `js/app.js` | Routeur (`#/`, `#/fiche/<id>`, `#/recherche?q=`, `#/lexique[/<id>]`, `#/quiz`, `#/sources[/<id>]`), rendu, recherche, quiz, listes. Aucun `innerHTML` avec du contenu : tout est construit avec le DOM. |
| `js/content.js` | **Le texte des 9 fiches.** `s: [...]` = sources citées pour le bloc. |
| `js/sources.js` | **Les 16 sources.** L’ordre donne le numéro `[n]`. |
| `js/lexique.js`, `js/quiz.js` | Lexique et quiz. |
| `js/art.js` | Illustrations WebP (et SVG de remplacement si `pret` est false). |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne. |
| `tests/e2e.mjs`, `tests/liens.mjs` | Tests Playwright et vérification des liens. |

## Sources et vérification

Tous les faits viennent des sources de la page « Sources », ouvertes et lues le 26 nov. 2026 : GeneReviews (CIP Overview), Orphanet (HSAN IV, forme SCN9A), NORD (CIP, HSAN IV), MedlinePlus Genetics (3 fiches), Cox et al. 2006 (Nature), Wikipédia FR (source secondaire, contexte seulement), et pour les ressources : Orphanet, Maladies Rares Info Services, FILNEMUS, RQMO, répertoire de la santé du Québec, CORD.

Choix de prudence : **aucun chiffre de prévalence inventé**. On reprend « moins de 1 sur 1 000 000 » (Orphanet, forme SCN9A) et « plusieurs centaines de cas rapportés » (Orphanet, HSAN IV) ; pour la France et le Québec : « très rare », sans chiffre. Le naloxone n’est pas présenté comme un traitement. Les fréquences de suivi (dentiste tous les 6 mois, etc.) sont celles de GeneReviews, indiquées comme telles.

Limite connue : les pages NCBI (GeneReviews) affichent un contrôle anti-robot aux navigateurs automatisés. La page existe et son contenu a été lu via NCBI Bookshelf.

## Tests

- `node tests/e2e.mjs [URL] [--shots]` : 412×915, 9 fiches, citations → sources, lexique, recherche, quiz (10 sur 10, meilleur score gardé), listes à cocher, tableau des sources, cibles tactiles ≥ 44 px, manifeste et installabilité (contexte persistant), service worker, hors ligne, console propre. Captures dans `/workspace/qa/analgesie-congenitale/`.
- `node tests/liens.mjs` : chaque lien de `js/sources.js` répond 200 dans Chrome.
- Depuis ce dossier : `npm install` une fois, puis un petit serveur (`python3 -m http.server 38417`).

## Illustrations (v1.1.0)

Livrées par « Atelier assets · 2D & 3D » le 26 nov. 2026. Style plat, calme, sans texte, sans plaie ni sang. Palette sarcelle `#17636A`, crème `#FAF6EF`, sable `#E8C9A0`. WebP de moins de 120 Ko, dans `img/`, listées dans `CORE` du service worker. Chaque image a un texte `alt` en français. L’accueil charge le hero en priorité (`fetchpriority="high"`) ; les autres sont en `loading="lazy"`.

| Fichier | Taille | Sujet |
|---|---|---|
| `img/hero.webp` | 1080×720 | Accueil : famille de dos qui se tient la main, bouclier discret. |
| `img/definition.webp` | 960×540 | Livre ouvert et main posée sur l’épaule d’un enfant (tête hors cadrage). |
| `img/causes.webp` | 960×540 | Double hélice d’ADN et arbre généalogique simple. |
| `img/symptomes.webp` | 960×540 | Silhouette d’enfant avec un halo doux. |
| `img/complications.webp` | 960×540 | Articulation du genou, schématique, sans blessure. |
| `img/diagnostic.webp` | 960×540 | Loupe, dossier et carte à double hélice. |
| `img/prise-en-charge.webp` | 960×540 | Soignants autour d’un enfant, bouclier. |
| `img/vivre-avec.webp` | 960×540 | Parent et enfant qui regardent une main, maison au cœur. |
| `img/faq.webp` | 960×540 | Deux personnes et des bulles de dialogue vides. |
| `img/ressources.webp` | 960×540 | Carte du monde, épingle, mains tendues. |
| `img/lexique.webp` | 960×320 | Bannière Lexique : livre ouvert. |
| `img/quiz.webp` | 960×320 | Bannière Quiz : bulles de dialogue. |
| `img/sources.webp` | 960×320 | Bannière Sources : loupe et dossier. |

Les tuiles de l’accueil (Lexique, Quiz, Sources) gardent un petit SVG. Pour changer une image : remplacer le fichier, éventuellement l’`alt` dans `js/art.js`, et monter `VERSION` dans `js/app.js` et `sw.js`.

## Changements 1.1.1

- Les zones tactiles des mots du lexique ne se chevauchent plus d’une ligne à l’autre (interligne plus haut, padding vertical limité). Les citations `[n]` font au moins 44 px de large.

## Changements 1.1.0

- Illustrations WebP intégrées (hero, 9 fiches, 3 bandeaux).
- Zones tactiles des mots du lexique et des citations `[n]` portées à au moins 44 px.

## Suite possible

- Relecture des textes par un professionnel de santé ou un centre de référence, avant diffusion large.
- Ressources québécoises plus précises (service de génétique médicale, plan d’intervention scolaire) si Pascal en connaît.
- Relecture du lexique en langage encore plus simple pour les enfants plus âgés.
- Captures d’écran dans le manifeste.
