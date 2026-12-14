import { FlashcardItem, GradeLevel, SubjectId } from '../types';

export interface CurriculumNotion {
  id: string;
  title: string;
  summary: string;
  cards: {
    id: string;
    front: string;
    back: string;
    hint?: string;
  }[];
}

export interface CurriculumChapterNode {
  id: string;
  grade: GradeLevel;
  subjectId: SubjectId;
  title: string;
  subtitle: string;
  notions: CurriculumNotion[];
}

export const CURRICULUM_2026_2027: CurriculumChapterNode[] = [
  // ===================== 6e =====================
  {
    id: '6e-maths-fractions',
    grade: '6e',
    subjectId: 'maths',
    title: 'Nombres décimaux & fractions simples',
    subtitle: 'Programme 6e · Nombres et calculs',
    notions: [
      {
        id: '6e-maths-n1',
        title: 'Fraction partage & fraction quotient',
        summary: 'Comprendre numérateur, dénominateur et valeur décimale.',
        cards: [
          {
            id: 'cur-6e-m-1',
            front: 'Dans la fraction 3/4, que représente le chiffre 4 ?',
            back: 'Le dénominateur : le nombre de parts égales qui forment l’unité.',
          },
          {
            id: 'cur-6e-m-2',
            front: 'Quelle est l’écriture décimale de la fraction 3/4 ?',
            back: '0,75 (car 3 ÷ 4 = 0,75).',
          },
        ],
      },
      {
        id: '6e-maths-n2',
        title: 'Comparaison de nombres décimaux',
        summary: 'Comparer partie entière puis dixièmes, centièmes, millièmes.',
        cards: [
          {
            id: 'cur-6e-m-3',
            front: 'Quel nombre est le plus grand : 4,2 ou 4,19 ?',
            back: '4,2 car 4,20 a 2 dixièmes alors que 4,19 n’a qu’1 dixième.',
          },
        ],
      },
    ],
  },
  {
    id: '6e-maths-geometrie',
    grade: '6e',
    subjectId: 'maths',
    title: 'Droites, angles & symétrie axiale',
    subtitle: 'Programme 6e · Espace et géométrie',
    notions: [
      {
        id: '6e-maths-g1',
        title: 'Médiatrice d’un segment',
        summary: 'Droite perpendiculaire passant par le milieu du segment.',
        cards: [
          {
            id: 'cur-6e-m-4',
            front: 'Quelle est la définition de la médiatrice d’un segment [AB] ?',
            back: 'La droite perpendiculaire à [AB] qui passe par son milieu.',
          },
        ],
      },
    ],
  },
  {
    id: '6e-francais-grammaire',
    grade: '6e',
    subjectId: 'francais',
    title: 'Classes grammaticales & fonctions simples',
    subtitle: 'Programme 6e · Étude de la langue',
    notions: [
      {
        id: '6e-fr-n1',
        title: 'Nature et fonction d’un mot',
        summary: 'Distinguer classe grammaticale (nom, verbe, adjectif) et rôle dans la phrase.',
        cards: [
          {
            id: 'cur-6e-f-1',
            front: 'Quelle différence entre la nature et la fonction d’un mot ?',
            back: 'La nature est son identité fixe (nom, verbe, adjectif) ; la fonction est son rôle dans la phrase (sujet, COD, attribut...).',
          },
        ],
      },
    ],
  },
  {
    id: '6e-hg-antiquite',
    grade: '6e',
    subjectId: 'histoire-geo',
    title: 'Premiers États, Grèce & Rome antique',
    subtitle: 'Programme 6e · Histoire',
    notions: [
      {
        id: '6e-hg-n1',
        title: 'La démocratie à Athènes (Ve siècle av. J.-C.)',
        summary: 'Ecclésia, citoyens, exclusion des femmes, métèques et esclaves.',
        cards: [
          {
            id: 'cur-6e-hg-1',
            front: 'Comment s’appelle l’assemblée des citoyens à Athènes ?',
            back: 'L’Ecclésia, qui vote les lois et décide de la guerre sur la Pnyx.',
          },
        ],
      },
    ],
  },
  {
    id: '6e-svt-vivant',
    grade: '6e',
    subjectId: 'svt',
    title: 'La cellule & l’unité du vivant',
    subtitle: 'Programme 6e · Le vivant',
    notions: [
      {
        id: '6e-svt-n1',
        title: 'Structure de la cellule',
        summary: 'Membrane, cytoplasme et noyau communs aux êtres vivants.',
        cards: [
          {
            id: 'cur-6e-svt-1',
            front: 'Quels sont les 3 éléments communs à une cellule animale ?',
            back: 'La membrane plasmique, le cytoplasme et le noyau.',
          },
        ],
      },
    ],
  },
  {
    id: '6e-anglais-bases',
    grade: '6e',
    subjectId: 'anglais',
    title: 'Présent simple & présentation',
    subtitle: 'Programme 6e · A1-A2',
    notions: [
      {
        id: '6e-en-n1',
        title: 'Auxiliaire BE et HAVE GOT',
        summary: 'Se présenter, parler de son âge, sa famille et ses goûts.',
        cards: [
          {
            id: 'cur-6e-en-1',
            front: 'Comment dit-on « J’ai 11 ans » en anglais ?',
            back: 'I am 11 years old (on utilise le verbe BE, jamais HAVE).',
          },
        ],
      },
    ],
  },

  // ===================== 5e =====================
  {
    id: '5e-maths-relatifs',
    grade: '5e',
    subjectId: 'maths',
    title: 'Nombres relatifs & priorités opératoires',
    subtitle: 'Programme 5e · Nombres et calculs',
    notions: [
      {
        id: '5e-maths-n1',
        title: 'Addition de nombres relatifs',
        summary: 'Même signe vs signes contraires et distance à zéro.',
        cards: [
          {
            id: 'cur-5e-m-1',
            front: 'Combien vaut (-7) + (+4) ?',
            back: '-3 (on garde le signe de la plus grande distance à zéro, 7 - 4 = 3).',
          },
        ],
      },
    ],
  },
  {
    id: '5e-pc-circuit',
    grade: '5e',
    subjectId: 'physique-chimie',
    title: 'Circuits électriques en série & dérivation',
    subtitle: 'Programme 5e · Énergie et électricité',
    notions: [
      {
        id: '5e-pc-n1',
        title: 'Boucle simple vs dérivation',
        summary: 'Comportement des lampes quand une ampoule grille.',
        cards: [
          {
            id: 'cur-5e-pc-1',
            front: 'Dans un circuit en série, que se passe-t-il si une lampe grille ?',
            back: 'Le circuit est ouvert : toutes les autres lampes s’éteignent.',
          },
        ],
      },
    ],
  },

  // ===================== 4e =====================
  {
    id: '4e-maths-pythagore',
    grade: '4e',
    subjectId: 'maths',
    title: 'Théorème de Pythagore & puissances',
    subtitle: 'Programme 4e · Géométrie & calcul littéral',
    notions: [
      {
        id: '4e-maths-n1',
        title: 'Égalité de Pythagore',
        summary: 'Calculer une longueur dans un triangle rectangle.',
        cards: [
          {
            id: 'cur-4e-m-1',
            front: 'Que dit le théorème de Pythagore dans un triangle ABC rectangle en A ?',
            back: 'BC² = AB² + AC² (le carré de l’hypoténuse égale la somme des carrés des deux autres côtés).',
          },
        ],
      },
    ],
  },
  {
    id: '4e-pc-ohm',
    grade: '4e',
    subjectId: 'physique-chimie',
    title: 'Loi d’Ohm & transformations chimiques',
    subtitle: 'Programme 4e · Physique-Chimie',
    notions: [
      {
        id: '4e-pc-n1',
        title: 'Relation U = R × I',
        summary: 'Tension en volts (V), résistance en ohms (Ω), intensité en ampères (A).',
        cards: [
          {
            id: 'cur-4e-pc-1',
            front: 'Quelle est la formule de la loi d’Ohm et ses unités ?',
            back: 'U = R × I, avec U en volts (V), R en ohms (Ω) et I en ampères (A).',
          },
        ],
      },
    ],
  },

  // ===================== 3e =====================
  {
    id: '3e-maths-thales',
    grade: '3e',
    subjectId: 'maths',
    title: 'Théorème de Thalès, fonctions & Brevet',
    subtitle: 'Programme 3e · Préparation Brevet',
    notions: [
      {
        id: '3e-maths-n1',
        title: 'Configuration de Thalès',
        summary: 'Droites parallèles et proportionnalité des longueurs.',
        cards: [
          {
            id: 'cur-3e-m-1',
            front: 'Quelle condition est indispensable pour appliquer le théorème de Thalès ?',
            back: 'Deux droites sécantes coupées par deux droites parallèles.',
          },
        ],
      },
      {
        id: '3e-maths-n2',
        title: 'Fonction linéaire et pourcentages',
        summary: 'f(x) = a·x modélise la proportionnalité.',
        cards: [
          {
            id: 'cur-3e-m-2',
            front: 'Quel coefficient multiplicateur correspond à une baisse de 20 % ?',
            back: '0,80 (car 1 - 20/100 = 0,80).',
          },
        ],
      },
    ],
  },
  {
    id: '3e-hg-guerres',
    grade: '3e',
    subjectId: 'histoire-geo',
    title: 'Guerres mondiales & Ve République',
    subtitle: 'Programme 3e · Histoire Brevet',
    notions: [
      {
        id: '3e-hg-n1',
        title: 'La Guerre froide et la construction européenne',
        summary: 'Monde bipolaire (1947-1991), CECA, Traité de Rome.',
        cards: [
          {
            id: 'cur-3e-hg-1',
            front: 'En quelle année est signé le Traité de Rome créant la CEE ?',
            back: 'En 1957 (par 6 pays fondateurs dont la France et la RFA).',
          },
        ],
      },
    ],
  },

  // ===================== 2de =====================
  {
    id: '2de-maths-vecteurs',
    grade: '2de',
    subjectId: 'maths',
    title: 'Vecteurs, droites & intervalles',
    subtitle: 'Programme 2de · Lycée général et technologique',
    notions: [
      {
        id: '2de-maths-n1',
        title: 'Colinéarité et déterminant',
        summary: 'Tester si deux vecteurs sont colinéaires via xy’ - yx’ = 0.',
        cards: [
          {
            id: 'cur-2de-m-1',
            front: 'Comment vérifier par le calcul que u(x ; y) et v(x’ ; y’) sont colinéaires ?',
            back: 'Leur déterminant est nul : x·y’ - y·x’ = 0.',
          },
        ],
      },
    ],
  },
  {
    id: '2de-pc-mole',
    grade: '2de',
    subjectId: 'physique-chimie',
    title: 'Quantité de matière (mole) & solutions',
    subtitle: 'Programme 2de · Constitution de la matière',
    notions: [
      {
        id: '2de-pc-n1',
        title: 'Relation n = m / M',
        summary: 'Masse molaire atomique et moléculaire.',
        cards: [
          {
            id: 'cur-2de-pc-1',
            front: 'Quelle relation relie la quantité de matière n, la masse m et la masse molaire M ?',
            back: 'n = m / M (n en mol, m en g, M en g·mol⁻¹).',
          },
        ],
      },
    ],
  },

  // ===================== 1re =====================
  {
    id: '1re-maths-derivation',
    grade: '1re',
    subjectId: 'maths',
    title: 'Dérivation & second degré',
    subtitle: 'Programme 1re · Spécialité Maths',
    notions: [
      {
        id: '1re-maths-n1',
        title: 'Discriminant Δ = b² - 4ac',
        summary: 'Résoudre ax² + bx + c = 0 selon le signe de Δ.',
        cards: [
          {
            id: 'cur-1re-m-1',
            front: 'Combien de racines réelles possède ax² + bx + c = 0 quand Δ > 0 ?',
            back: 'Deux racines réelles distinctes : (-b - √Δ)/(2a) et (-b + √Δ)/(2a).',
          },
        ],
      },
      {
        id: '1re-maths-n2',
        title: 'Nombre dérivé & tangente',
        summary: 'Équation de la tangente y = f’(a)(x - a) + f(a).',
        cards: [
          {
            id: 'cur-1re-m-2',
            front: 'Quelle est l’équation réduite de la tangente à Cf au point d’abscisse a ?',
            back: 'y = f’(a)(x - a) + f(a).',
          },
        ],
      },
    ],
  },
  {
    id: '1re-francais-eaf',
    grade: '1re',
    subjectId: 'francais',
    title: 'Méthode du commentaire & dissertation (EAF)',
    subtitle: 'Programme 1re · Bac de français',
    notions: [
      {
        id: '1re-fr-n1',
        title: 'Les 4 objets d’étude du Bac de français',
        summary: 'Poésie, littérature d’idées, roman/récit, théâtre.',
        cards: [
          {
            id: 'cur-1re-f-1',
            front: 'Quels sont les 4 objets d’étude du programme de français en 1re ?',
            back: 'La poésie du XIXe au XXIe siècle, la littérature d’idées du XVIe au XVIIIe, le roman et le récit du Moyen Âge au XXIe, le théâtre du XVIIe au XXIe.',
          },
        ],
      },
    ],
  },

  // ===================== Terminale =====================
  {
    id: 'term-maths-limites',
    grade: 'terminale',
    subjectId: 'maths',
    title: 'Limites, logarithme & intégrales',
    subtitle: 'Programme Terminale · Spécialité Maths',
    notions: [
      {
        id: 'term-maths-n1',
        title: 'Propriétés du logarithme népérien ln',
        summary: 'ln(ab) = ln(a) + ln(b), dérivée 1/x sur ]0 ; +∞[.',
        cards: [
          {
            id: 'cur-term-m-1',
            front: 'Quelle est la dérivée de ln(u(x)) sur un intervalle où u > 0 ?',
            back: 'u’(x) / u(x).',
          },
        ],
      },
    ],
  },
  {
    id: 'term-svt-genetique',
    grade: 'terminale',
    subjectId: 'svt',
    title: 'Génétique, méiose & brassages',
    subtitle: 'Programme Terminale · Spécialité SVT',
    notions: [
      {
        id: 'term-svt-n1',
        title: 'Brassage intrachromosomique et interchromosomique',
        summary: 'Diversité des gamètes en prophase I et anaphase I.',
        cards: [
          {
            id: 'cur-term-svt-1',
            front: 'À quelle phase de la méiose a lieu le crossing-over (brassage intrachromosomique) ?',
            back: 'En prophase I de méiose (entre chromatides de chromosomes homologues).',
          },
        ],
      },
    ],
  },
];

export function getCurriculumChaptersForGrade(
  grade: GradeLevel,
  subjectId?: SubjectId
): CurriculumChapterNode[] {
  return CURRICULUM_2026_2027.filter(
    (node) => node.grade === grade && (!subjectId || node.subjectId === subjectId)
  );
}

export function getCurriculumFlashcards(
  grade: GradeLevel,
  subjectId?: SubjectId,
  chapterTitle?: string,
  notionId?: string
): FlashcardItem[] {
  const nodes = getCurriculumChaptersForGrade(grade, subjectId).filter(
    (n) => !chapterTitle || chapterTitle === 'all' || n.title === chapterTitle
  );
  const out: FlashcardItem[] = [];
  for (const node of nodes) {
    for (const notion of node.notions) {
      if (notionId && notion.id !== notionId) continue;
      for (const c of notion.cards) {
        out.push({
          id: c.id,
          front: c.front,
          back: c.back,
          subjectId: node.subjectId,
          chapterId: node.id,
          chapterTitle: node.title,
          notionTitle: notion.title,
          grade: node.grade,
        });
      }
    }
  }
  return out;
}

export function searchCurriculumNotions(
  grade: GradeLevel,
  queryText: string,
  subjectId?: SubjectId
): {
  chapter: CurriculumChapterNode;
  notion: CurriculumNotion;
}[] {
  const q = queryText.trim().toLowerCase();
  const nodes = getCurriculumChaptersForGrade(grade, subjectId);
  const matches: { chapter: CurriculumChapterNode; notion: CurriculumNotion }[] = [];

  for (const chapter of nodes) {
    for (const notion of chapter.notions) {
      if (
        !q ||
        notion.title.toLowerCase().includes(q) ||
        notion.summary.toLowerCase().includes(q) ||
        chapter.title.toLowerCase().includes(q)
      ) {
        matches.push({ chapter, notion });
      }
    }
  }
  return matches;
}
