// Illustrations livrées (WebP). Si pret est false, un SVG de remplacement s’affiche.
export const ILLU = {
  hero: { fichier: 'img/hero.webp', w: 1080, h: 720, pret: true, alt: 'Une famille vue de dos : deux adultes et un enfant se tiennent la main sur un chemin clair, entre des collines. Un petit bouclier apparaît dans le ciel.' },
  definition: { fichier: 'img/definition.webp', w: 960, h: 540, pret: true, alt: 'Un livre ouvert sur une table, et une main d’adulte posée sur l’épaule d’un enfant dont on ne voit pas la tête.' },
  causes: { fichier: 'img/causes.webp', w: 960, h: 540, pret: true, alt: 'Une double hélice d’ADN à côté d’un arbre généalogique simple, formé de trois cercles reliés.' },
  symptomes: { fichier: 'img/symptomes.webp', w: 960, h: 540, pret: true, alt: 'Silhouette d’un enfant debout, entourée d’un halo doux.' },
  complications: { fichier: 'img/complications.webp', w: 960, h: 540, pret: true, alt: 'Schéma d’une articulation du genou, vue de face, sans blessure.' },
  diagnostic: { fichier: 'img/diagnostic.webp', w: 960, h: 540, pret: true, alt: 'Une loupe, un dossier et une carte illustrée d’une double hélice, posés parmi des plantes.' },
  'prise-en-charge': { fichier: 'img/prise-en-charge.webp', w: 960, h: 540, pret: true, alt: 'Trois soignants entourent un enfant assis au sol. Un petit bouclier apparaît dans le ciel.' },
  'vivre-avec': { fichier: 'img/vivre-avec.webp', w: 960, h: 540, pret: true, alt: 'Un parent et un enfant assis par terre devant une maison au toit orné d’un cœur ; le parent tient la main de l’enfant.' },
  faq: { fichier: 'img/faq.webp', w: 960, h: 540, pret: true, alt: 'Deux personnes de profil, face à face, avec des bulles de dialogue vides entre elles.' },
  ressources: { fichier: 'img/ressources.webp', w: 960, h: 540, pret: true, alt: 'Une carte du monde avec une épingle au centre, entourée de quatre mains tendues.' },
  lexique: { fichier: 'img/lexique.webp', w: 960, h: 320, pret: true, alt: 'Un livre ouvert sur une table claire.' },
  quiz: { fichier: 'img/quiz.webp', w: 960, h: 320, pret: true, alt: 'Plusieurs bulles de dialogue vides, en tons de sarcelle et de sable.' },
  sources: { fichier: 'img/sources.webp', w: 960, h: 320, pret: true, alt: 'Une loupe, un dossier et une carte illustrée d’une double hélice.' },
};

const G = {
  definition: '<path d="M120 62q20-10 40 0q20-10 40 0v62q-20-10-40 0q-20-10-40 0z"/><path d="M160 62v62"/>',
  causes: '<path d="M130 56C130 90 190 90 190 124"/><path d="M190 56C190 90 130 90 130 124"/><path d="M140 70h40M136 90h48M140 110h40"/>',
  symptomes: '<circle cx="160" cy="68" r="14"/><path d="M130 126v-8a30 28 0 0 1 60 0v8z"/>',
  complications: '<path d="M128 126l22-32"/><circle cx="160" cy="84" r="12"/><path d="M170 74l24-32"/>',
  diagnostic: '<circle cx="154" cy="82" r="24"/><path d="M172 100l22 24"/>',
  'prise-en-charge': '<path d="M160 52l36 12v28c0 22-16 34-36 42c-20-8-36-20-36-42V64z"/><path d="M146 92l10 10l20-22"/>',
  'vivre-avec': '<path d="M122 98l38-34l38 34v28h-76z"/><path d="M160 116c-14-9-14-22-4-22c4 0 4 4 4 4s0-4 4-4c10 0 10 13-4 22z"/>',
  faq: '<path d="M126 58h68a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-38l-20 16v-16h-10a10 10 0 0 1-10-10V68a10 10 0 0 1 10-10z"/><path d="M152 82c0-12 22-12 22 0c0 9-11 9-11 17"/><path d="M163 108v.5"/>',
  ressources: '<path d="M160 128c-24-28-30-38-30-52a30 30 0 0 1 60 0c0 14-6 24-30 52z"/><circle cx="160" cy="76" r="10"/>',
  lexique: '<path d="M126 124l22-62h8l22 62"/><path d="M136 102h36"/><path d="M184 66v58"/>',
  quiz: '<circle cx="160" cy="90" r="34"/><path d="M148 80c0-14 24-14 24 0c0 10-12 10-12 22"/><path d="M160 116v.5"/>',
  sources: '<path d="M130 58h44l16 16v52h-60z"/><path d="M174 58v16h16"/><path d="M142 92h36M142 106h36"/>',
};

export function art(id) {
  const hero = id === 'hero';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', hero ? '0 0 360 240' : '0 0 320 180');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'art-svg');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const inner = hero
    ? '<rect width="360" height="240" class="a-bg"/><circle cx="270" cy="62" r="34" class="a-sun"/><path d="M0 170q70-48 150-20t210-26v116H0z" class="a-hill2"/><path d="M0 196q90-36 170-8t190-14v66H0z" class="a-hill1"/><g class="a-line" transform="translate(20 6) scale(1)"><path d="M140 66l40 14v32c0 24-18 38-40 46c-22-8-40-22-40-46V80z"/><path d="M123 112l12 12l24-26"/></g>'
    : `<rect width="320" height="180" class="a-bg"/><circle cx="64" cy="40" r="46" class="a-sun"/><circle cx="276" cy="150" r="64" class="a-hill2"/><g class="a-line">${G[id] || G.definition}</g>`;
  svg.innerHTML = inner;
  return svg;
}
