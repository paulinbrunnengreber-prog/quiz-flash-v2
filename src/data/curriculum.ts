import { FlashcardItem, LunarChapter, PlanetSubject, SubjectId } from '../types';

export const PLANET_SUBJECTS: PlanetSubject[] = [
  {
    id: 'maths',
    bankSlug: 'mathematiques',
    name: 'Mathématiques',
    subtitle: 'Nombres, géométrie et problèmes',
    accentColor: '#FACC15',
    glowColor: 'rgba(250, 204, 21, 0.25)',
    ringColor: 'border-amber-400/40',
    chapters: [
      {
        id: 'maths-fractions',
        subjectId: 'maths',
        title: 'Fractions et nombres décimaux',
        subtitle: 'Comparer, simplifier et calculer avec des fractions',
        orbitTag: 'Lune Alpha',
        durationMin: 5,
        formulaOrRule: 'a/b = (a × k) / (b × k) avec b ≠ 0 et k ≠ 0',
        keyPoints: [
          'Le numérateur (en haut) indique le nombre de parts prises ; le dénominateur (en bas) indique en combien de parts égales on partage l’unité.',
          'Pour passer d’une fraction décimale (dénominateur 10, 100, 1000) à un nombre décimal, on décale la virgule vers la gauche.',
          'Deux fractions sont égales si on multiplie ou divise le numérateur et le dénominateur par un même nombre non nul.',
        ],
        flashcards: [
          { id: 'fc-m1', front: 'Comment appelle-t-on le nombre du haut dans une fraction ?', back: 'Le numérateur.' },
          { id: 'fc-m2', front: 'Quelle est l’écriture décimale de 3/4 ?', back: '0,75 (car 3 ÷ 4 = 0,75 ou 75/100).' },
          { id: 'fc-m3', front: 'Que vaut 12/100 en écriture décimale ?', back: '0,12.' },
        ],
        questions: [
          {
            id: 'q-m1',
            question: 'Quelle fraction est égale à 0,25 ?',
            options: ['1/2', '1/4', '1/5', '2/5'],
            correctIndex: 1,
            explanation: '0,25 = 25/100. En divisant le numérateur et le dénominateur par 25, on obtient 1/4.',
            hint: 'Pense à combien de quarts forment une unité (100 centimes).',
          },
          {
            id: 'q-m2',
            question: 'Dans la fraction 7/9, quel est le dénominateur ?',
            options: ['7', '9', '16', '2'],
            correctIndex: 1,
            explanation: 'Le dénominateur est toujours le nombre situé sous la barre de fraction, ici 9.',
          },
          {
            id: 'q-m3',
            question: 'Combien vaut 3/10 + 45/100 ?',
            options: ['48/110', '0,75', '0,48', '7,5'],
            correctIndex: 1,
            explanation: '3/10 = 30/100. Donc 30/100 + 45/100 = 75/100 = 0,75.',
          },
          {
            id: 'q-m4',
            question: 'Laquelle de ces fractions est la plus grande ?',
            options: ['3/8', '5/8', '1/8', '7/8'],
            correctIndex: 3,
            explanation: 'Quand deux fractions ont le même dénominateur, la plus grande est celle qui a le plus grand numérateur : 7/8.',
          },
          {
            id: 'q-m5',
            question: 'Si on simplifie la fraction 12/18 au maximum, on obtient :',
            options: ['6/9', '4/6', '2/3', '3/4'],
            correctIndex: 2,
            explanation: 'On divise 12 et 18 par leur plus grand diviseur commun, qui est 6 : 12÷6 = 2 et 18÷6 = 3, soit 2/3.',
          },
        ],
      },
      {
        id: 'maths-geometrie',
        subjectId: 'maths',
        title: 'Angles, triangles et périmètres',
        subtitle: 'Propriétés des figures planes et mesures',
        orbitTag: 'Lune Bêta',
        durationMin: 5,
        formulaOrRule: 'Périmètre du rectangle = 2 × (L + l) · Somme des angles d’un triangle = 180°',
        keyPoints: [
          'Un angle droit mesure exactement 90°, un angle aigu mesure moins de 90° et un angle obtus entre 90° et 180°.',
          'Un triangle isocèle possède deux côtés de même longueur ; un triangle équilatéral possède trois côtés égaux et trois angles de 60°.',
          'Le périmètre d’une figure est la longueur totale de son contour.',
        ],
        flashcards: [
          { id: 'fc-m4', front: 'Quelle est la somme des trois angles d’un triangle ?', back: '180°.' },
          { id: 'fc-m5', front: 'Quelle est la formule du périmètre d’un carré de côté c ?', back: 'P = 4 × c.' },
        ],
        questions: [
          {
            id: 'q-mg1',
            question: 'Un angle qui mesure 125° est un angle :',
            options: ['Aigu', 'Droit', 'Obtus', 'Plat'],
            correctIndex: 2,
            explanation: 'Un angle compris entre 90° et 180° est un angle obtus.',
          },
          {
            id: 'q-mg2',
            question: 'Quel est le périmètre d’un rectangle de longueur 7 cm et de largeur 4 cm ?',
            options: ['11 cm', '22 cm', '28 cm', '14 cm'],
            correctIndex: 1,
            explanation: 'Périmètre = 2 × (7 + 4) = 2 × 11 = 22 cm.',
          },
          {
            id: 'q-mg3',
            question: 'Dans un triangle équilatéral, chaque angle mesure :',
            options: ['45°', '60°', '90°', '120°'],
            correctIndex: 1,
            explanation: 'Les 3 angles sont égaux et leur somme vaut 180°, donc 180° ÷ 3 = 60°.',
          },
          {
            id: 'q-mg4',
            question: 'Comment appelle-t-on deux droites qui se coupent en formant un angle droit ?',
            options: ['Parallèles', 'Sécantes obliques', 'Perpendiculaires', 'Confondues'],
            correctIndex: 2,
            explanation: 'Deux droites perpendiculaires se coupent en formant un angle de 90°.',
          },
        ],
      },
      {
        id: 'maths-proportionnalite',
        subjectId: 'maths',
        title: 'Proportionnalité et pourcentages',
        subtitle: 'Tableaux, coefficient et calculs rapides',
        orbitTag: 'Lune Gamma',
        durationMin: 4,
        formulaOrRule: '50% = ÷ 2 · 25% = ÷ 4 · 10% = ÷ 10',
        keyPoints: [
          'Deux grandeurs sont proportionnelles si l’on passe de l’une à l’autre en multipliant toujours par le même nombre (le coefficient de proportionnalité).',
          'Prendre p % d’une quantité revient à la multiplier par p/100.',
        ],
        flashcards: [
          { id: 'fc-m6', front: 'Comment calculer facilement 25 % d’un nombre ?', back: 'On le divise par 4.' },
          { id: 'fc-m7', front: 'Que vaut 10 % de 240 ?', back: '24.' },
        ],
        questions: [
          {
            id: 'q-mp1',
            question: '3 cahiers coûtent 6 €. Combien coûtent 5 cahiers identiques ?',
            options: ['8 €', '9 €', '10 €', '12 €'],
            correctIndex: 2,
            explanation: '1 cahier coûte 6 ÷ 3 = 2 €. Donc 5 cahiers coûtent 5 × 2 = 10 €.',
          },
          {
            id: 'q-mp2',
            question: 'Un pull à 40 € est soldé à -25 %. Quel est le montant de la réduction ?',
            options: ['5 €', '10 €', '15 €', '25 €'],
            correctIndex: 1,
            explanation: '25 % de 40 € correspond au quart de 40 €, soit 40 ÷ 4 = 10 €.',
          },
          {
            id: 'q-mp3',
            question: 'Une voiture roule à vitesse constante : 90 km en 1 heure. Quelle distance parcourt-elle en 2 h 30 min ?',
            options: ['180 km', '210 km', '225 km', '240 km'],
            correctIndex: 2,
            explanation: 'En 2 h elle fait 180 km, et en 30 min (0,5 h) elle fait 45 km. Total : 180 + 45 = 225 km.',
          },
        ],
      },
    ],
  },
  {
    id: 'francais',
    bankSlug: 'francais',
    name: 'Français',
    subtitle: 'Langue, littérature et écriture',
    accentColor: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.25)',
    ringColor: 'border-pink-400/40',
    chapters: [
      {
        id: 'fr-classes-grammaticales',
        subjectId: 'francais',
        title: 'Classes grammaticales et fonctions',
        subtitle: 'Nature des mots, sujet, COD et attributs',
        orbitTag: 'Lune Plume',
        durationMin: 5,
        formulaOrRule: 'Nature = identité du mot (nom, verbe, adjectif) · Fonction = rôle dans la phrase (sujet, COD)',
        keyPoints: [
          'Les classes variables : nom, déterminant, adjectif, pronom, verbe.',
          'Les classes invariables : adverbe, préposition, conjonction de coordination (mais, ou, et, donc, or, ni, car).',
          'Le COD répond à la question « qui ? » ou « quoi ? » posée directement après le verbe.',
        ],
        flashcards: [
          { id: 'fc-f1', front: 'Quelles sont les 7 conjonctions de coordination ?', back: 'Mais, ou, et, donc, or, ni, car.' },
          { id: 'fc-f2', front: 'Comment trouver le COD dans une phrase ?', back: 'On pose la question « qui ? » ou « quoi ? » juste après le verbe.' },
        ],
        questions: [
          {
            id: 'q-f1',
            question: 'Dans « Le petit chat dort paisiblement », quelle est la classe grammaticale de « paisiblement » ?',
            options: ['Adjectif qualificatif', 'Adverbe', 'Nom commun', 'Préposition'],
            correctIndex: 1,
            explanation: '« Paisiblement » est un mot invariable qui modifie le sens du verbe « dort » : c’est un adverbe de manière.',
          },
          {
            id: 'q-f2',
            question: 'Dans « Camille lit un roman d’aventures », quelle est la fonction de « un roman d’aventures » ?',
            options: ['Sujet', 'Complément d’objet indirect (COI)', 'Complément d’objet direct (COD)', 'Complément circonstanciel'],
            correctIndex: 2,
            explanation: 'Camille lit quoi ? Un roman d’aventures. Il n’y a pas de préposition entre le verbe et le groupe : c’est un COD.',
          },
          {
            id: 'q-f3',
            question: 'Lequel de ces mots est une conjonction de coordination ?',
            options: ['Très', 'Dans', 'Donc', 'Pendant'],
            correctIndex: 2,
            explanation: '« Donc » fait partie des 7 conjonctions de coordination (mais, ou, et, donc, or, ni, car).',
          },
          {
            id: 'q-f4',
            question: 'Dans « Les nuages semblent menaçants », « menaçants » est :',
            options: ['COD', 'Attribut du sujet', 'Complément du nom', 'Sujet'],
            correctIndex: 1,
            explanation: 'Après un verbe d’état comme « sembler », l’adjectif qui qualifie le sujet est attribut du sujet.',
          },
        ],
      },
      {
        id: 'fr-conjugaison',
        subjectId: 'francais',
        title: 'Temps du récit et accords',
        subtitle: 'Imparfait, passé simple et accord du participe passé',
        orbitTag: 'Lune Verset',
        durationMin: 5,
        formulaOrRule: 'Avec être : accord avec le sujet · Avec avoir : jamais d’accord avec le sujet',
        keyPoints: [
          'Dans un récit au passé, l’imparfait décrit le décor ou les actions habituelles ; le passé simple exprime les actions brèves de premier plan.',
          'Le participe passé employé avec l’auxiliaire « être » s’accorde en genre et en nombre avec le sujet.',
        ],
        flashcards: [
          { id: 'fc-f3', front: 'Quel temps utilise-t-on pour une action soudaine dans un récit au passé ?', back: 'Le passé simple.' },
          { id: 'fc-f4', front: 'Comment conjuguer « finir » à la 3e personne du pluriel du passé simple ?', back: 'Ils finirent.' },
        ],
        questions: [
          {
            id: 'q-fc1',
            question: 'Complétez : « Les exploratrices sont ... vers la planète lointaine. »',
            options: ['parti', 'partis', 'partie', 'parties'],
            correctIndex: 3,
            explanation: 'Avec l’auxiliaire « être », le participe passé s’accorde avec le sujet féminin pluriel « Les exploratrices » → parties.',
          },
          {
            id: 'q-fc2',
            question: 'Quelle forme correspond au passé simple de « prendre » avec « nous » ?',
            options: ['Nous prenions', 'Nous prîmes', 'Nous prendrons', 'Nous avons pris'],
            correctIndex: 1,
            explanation: 'Au passé simple, « prendre » donne : je pris, tu pris, il prit, nous prîmes.',
          },
          {
            id: 'q-fc3',
            question: 'Dans un conte, quel temps exprime l’action soudaine : « Il marchait tranquillement quand soudain le dragon ... » ?',
            options: ['apparaissait', 'apparut', 'apparaîtra', 'est apparu'],
            correctIndex: 1,
            explanation: 'L’action soudaine introduite par « quand soudain » s’écrit au passé simple : apparut.',
          },
        ],
      },
    ],
  },
  {
    id: 'histoire-geo',
    bankSlug: 'histoire-geographie',
    name: 'Histoire-Géographie',
    subtitle: 'Histoire et territoires du monde',
    accentColor: '#FBBF24',
    glowColor: 'rgba(251, 191, 36, 0.24)',
    ringColor: 'border-yellow-500/40',
    chapters: [
      {
        id: 'hg-antiquite',
        subjectId: 'histoire-geo',
        title: 'Les débuts de l’humanité et l’Antiquité',
        subtitle: 'Du Néolithique aux premières cités grecques et romaines',
        orbitTag: 'Lune Athéna',
        durationMin: 5,
        keyPoints: [
          'Vers 3 300 av. J.-C., l’invention de l’écriture en Mésopotamie marque le passage de la Préhistoire à l’Histoire.',
          'Au Ve siècle av. J.-C., Athènes invente la démocratie directe : les citoyens votent les lois à l’Ecclésia.',
          'La République romaine puis l’Empire romain unifient le bassin méditerranéen grâce aux voies romaines et au droit.',
        ],
        flashcards: [
          { id: 'fc-hg1', front: 'Quel événement marque la fin de la Préhistoire ?', back: 'L’invention de l’écriture (vers 3 300 av. J.-C.).' },
          { id: 'fc-hg2', front: 'Comment s’appelle l’assemblée des citoyens à Athènes ?', back: 'L’Ecclésia.' },
        ],
        questions: [
          {
            id: 'q-hg1',
            question: 'À la Révolution néolithique, les humains deviennent sédentaires principalement grâce à :',
            options: ['L’invention de l’imprimerie', 'L’agriculture et l’élevage', 'La découverte de l’électricité', 'La navigation à vapeur'],
            correctIndex: 1,
            explanation: 'En cultivant la terre et en élevant des animaux vers -10 000 ans, les hommes s’installent dans des villages permanents.',
          },
          {
            id: 'q-hg2',
            question: 'Où est apparue l’écriture cunéiforme vers 3 300 av. J.-C. ?',
            options: ['En Gaule', 'En Mésopotamie', 'En Grèce', 'En Scandinavie'],
            correctIndex: 1,
            explanation: 'Les tablettes d’argile en écriture cunéiforme sont apparues en Mésopotamie (entre le Tigre et l’Euphrate).',
          },
          {
            id: 'q-hg3',
            question: 'Dans la démocratie athénienne du Ve siècle av. J.-C., qui pouvait voter à l’Ecclésia ?',
            options: ['Tous les habitants sans exception', 'Uniquement les citoyens hommes adultes nés de parents athéniens', 'Uniquement les femmes et les métèques', 'Uniquement le roi'],
            correctIndex: 1,
            explanation: 'À Athènes, les femmes, les esclaves et les métèques (étrangers) étaient exclus de la citoyenneté.',
          },
        ],
      },
      {
        id: 'hg-geographie',
        subjectId: 'histoire-geo',
        title: 'Habiter la Terre et les métropoles',
        subtitle: 'Répartition de la population et espaces géographiques',
        orbitTag: 'Lune Horizon',
        durationMin: 4,
        keyPoints: [
          'Plus de la moitié de l’humanité vit aujourd’hui dans des villes, notamment dans de grandes métropoles.',
          'Les principaux foyers de peuplement se trouvent en Asie de l’Est, en Asie du Sud et en Europe.',
          'Les littoraux attirent de nombreuses activités : commerce maritime, tourisme et industrie.',
        ],
        flashcards: [
          { id: 'fc-hg3', front: 'Qu’est-ce qu’une métropole ?', back: 'Une grande ville qui concentre population, emplois, pouvoirs politiques et économiques.' },
          { id: 'fc-hg4', front: 'Qu’est-ce que la littoralisation ?', back: 'La concentration des populations et des activités économiques sur les côtes (littoraux).' },
        ],
        questions: [
          {
            id: 'q-hg4',
            question: 'Lequel de ces espaces fait partie des trois plus grands foyers de peuplement du monde ?',
            options: ['Le Sahara', 'L’Asie du Sud (Inde)', 'L’Antarctique', 'L’Amazonie centrale'],
            correctIndex: 1,
            explanation: 'L’Asie du Sud, l’Asie de l’Est et l’Europe concentrent la majorité de la population mondiale.',
          },
          {
            id: 'q-hg5',
            question: 'Comment appelle-t-on l’étalement d’une ville sur les campagnes environnantes ?',
            options: ['La périurbanisation', 'La désertification', 'La glaciation', 'L’insularité'],
            correctIndex: 0,
            explanation: 'La périurbanisation désigne le développement de zones résidentielles et d’activités autour des villes.',
          },
        ],
      },
    ],
  },
  {
    id: 'svt',
    bankSlug: 'svt',
    name: 'SVT',
    subtitle: 'Le vivant, la Terre et l’environnement',
    accentColor: '#4ADE80',
    glowColor: 'rgba(74, 222, 128, 0.24)',
    ringColor: 'border-emerald-400/40',
    chapters: [
      {
        id: 'svt-cellule',
        subjectId: 'svt',
        title: 'La cellule et l’unité du vivant',
        subtitle: 'Observation au microscope et organisation des êtres vivants',
        orbitTag: 'Lune Bio',
        durationMin: 5,
        keyPoints: [
          'Tous les êtres vivants (animaux, végétaux, champignons, bactéries) sont constitués d’une ou plusieurs cellules.',
          'Une cellule possède toujours une membrane plasmique et un cytoplasme ; les cellules eucaryotes possèdent en plus un noyau.',
          'La cellule végétale possède en plus une paroi rigide et souvent des chloroplastes qui réalisent la photosynthèse.',
        ],
        flashcards: [
          { id: 'fc-s1', front: 'Quel est le point commun à tous les êtres vivants ?', back: 'Ils sont tous constitués d’au moins une cellule.' },
          { id: 'fc-s2', front: 'Quel organite donne leur couleur verte aux feuilles et permet la photosynthèse ?', back: 'Le chloroplaste.' },
        ],
        questions: [
          {
            id: 'q-s1',
            question: 'Quel élément délimite l’extérieur et l’intérieur de toute cellule ?',
            options: ['La racine', 'La membrane plasmique', 'La chlorophylle', 'L’os'],
            correctIndex: 1,
            explanation: 'Toute cellule est entourée d’une membrane qui renferme le cytoplasme.',
          },
          {
            id: 'q-s2',
            question: 'Un être vivant constitué d’une seule cellule s’appelle :',
            options: ['Multicellulaire', 'Unicellulaire', 'Minéral', 'Vertébré'],
            correctIndex: 1,
            explanation: 'Une bactérie ou une levure est un organisme unicellulaire : il ne possède qu’une unique cellule.',
          },
          {
            id: 'q-s3',
            question: 'De quoi ont besoin les plantes vertes pour fabriquer leur matière organique lors de la photosynthèse ?',
            options: ['Uniquement de viande', 'De lumière, d’eau, de sels minéraux et de dioxyde de carbone (CO₂)', 'Uniquement d’obscurité et d’azote', 'De pétrole'],
            correctIndex: 1,
            explanation: 'Les végétaux chlorophylliens utilisent l’énergie lumineuse pour transformer eau, sels minéraux et CO₂ en matière organique.',
          },
          {
            id: 'q-s4',
            question: 'Dans une chaîne alimentaire, comment appelle-t-on les végétaux qui produisent la première matière organique ?',
            options: ['Les décomposeurs', 'Les producteurs primaires', 'Les carnivores', 'Les parasites'],
            correctIndex: 1,
            explanation: 'Les végétaux chlorophylliens sont des producteurs primaires à la base des réseaux trophiques.',
          },
          {
            id: 'q-s5',
            question: 'Quel instrument permet d’observer des cellules invisibles à l’œil nu ?',
            options: ['Le télescope', 'Le baromètre', 'Le microscope optique', 'La boussole'],
            correctIndex: 2,
            explanation: 'Le microscope grossit plusieurs centaines de fois les structures microscopiques comme les cellules.',
          },
        ],
      },
      {
        id: 'svt-planete',
        subjectId: 'svt',
        title: 'La Terre dans le système solaire',
        subtitle: 'Conditions de vie et climats',
        orbitTag: 'Lune Gaïa',
        durationMin: 4,
        keyPoints: [
          'La Terre est la 3e planète à partir du Soleil et possède de l’eau liquide en surface grâce à sa distance idéale et à son atmosphère.',
          'La rotation de la Terre sur elle-même en 24 h explique l’alternance jour/nuit.',
          'La révolution de la Terre autour du Soleil (365,25 jours) et l’inclinaison de son axe expliquent les saisons.',
        ],
        flashcards: [
          { id: 'fc-s3', front: 'Qu’est-ce qui provoque l’alternance du jour et de la nuit ?', back: 'La rotation de la Terre sur elle-même en 24 heures.' },
          { id: 'fc-s4', front: 'Combien de temps dure une révolution complète de la Terre autour du Soleil ?', back: 'Environ 365,25 jours (1 an).' },
        ],
        questions: [
          {
            id: 'q-sp1',
            question: 'Quelle planète est la plus proche du Soleil ?',
            options: ['Vénus', 'Terre', 'Mercure', 'Mars'],
            correctIndex: 2,
            explanation: 'L’ordre à partir du Soleil est : Mercure, Vénus, Terre, Mars, Jupiter, Saturne, Uranus, Neptune.',
          },
          {
            id: 'q-sp2',
            question: 'Pourquoi trouve-t-on de l’eau liquide en grande quantité sur Terre ?',
            options: ['Parce qu’elle est la plus grande planète', 'Grâce à sa température moyenne permettant l’état liquide et à son atmosphère', 'Parce qu’elle n’a pas de gravité', 'Parce qu’elle ne tourne pas'],
            correctIndex: 1,
            explanation: 'La position de la Terre dans la zone habitable et l’effet de serre naturel maintiennent une température moyenne d’environ 15 °C.',
          },
        ],
      },
    ],
  },
  {
    id: 'anglais',
    bankSlug: 'anglais',
    name: 'Anglais',
    subtitle: 'Compréhension et expression',
    accentColor: '#22D3EE',
    glowColor: 'rgba(34, 211, 238, 0.24)',
    ringColor: 'border-cyan-400/40',
    chapters: [
      {
        id: 'en-present',
        subjectId: 'anglais',
        title: 'Présent simple et présent en BE + -ING',
        subtitle: 'Habitudes vs actions en train de se dérouler',
        orbitTag: 'Lune London',
        durationMin: 4,
        formulaOrRule: 'Present simple (habitude) : She plays · Present BE + -ING (en ce moment) : She is playing',
        keyPoints: [
          'Le présent simple exprime une vérité générale ou une habitude (on ajoute -s à la 3e personne du singulier : he/she/it).',
          'Le présent BE + -ING décrit une action en cours au moment où l’on parle.',
          'À la forme négative ou interrogative au présent simple, on utilise l’auxiliaire DO / DOES.',
        ],
        flashcards: [
          { id: 'fc-e1', front: 'Comment dit-on « Elle aime la musique » au présent simple ?', back: 'She likes music. (ne pas oublier le -s à la 3e personne !)' },
          { id: 'fc-e2', front: 'Quel auxiliaire utilise-t-on pour poser une question au présent simple avec « he » ?', back: 'Does (ex: Does he live in Paris?).' },
        ],
        questions: [
          {
            id: 'q-e1',
            question: 'Complétez : « Look! Tom ... a comic book right now. »',
            options: ['reads', 'is reading', 'read', 'reading'],
            correctIndex: 1,
            explanation: '« Look! » et « right now » indiquent une action en train de se dérouler : on utilise BE + -ING → is reading.',
          },
          {
            id: 'q-e2',
            question: 'Choisissez la phrase correcte au présent simple :',
            options: ['My sister don’t like spiders.', 'My sister doesn’t likes spiders.', 'My sister doesn’t like spiders.', 'My sister not like spiders.'],
            correctIndex: 2,
            explanation: 'Avec « my sister » (she), on utilise « doesn’t » suivi de la base verbale sans -s : doesn’t like.',
          },
          {
            id: 'q-e3',
            question: 'Que signifie l’expression « What time is it? » ?',
            options: ['Quel jour sommes-nous ?', 'Quelle heure est-il ?', 'Quel âge as-tu ?', 'Où habites-tu ?'],
            correctIndex: 1,
            explanation: '« What time is it? » permet de demander l’heure en anglais.',
          },
        ],
      },
      {
        id: 'en-vocab',
        subjectId: 'anglais',
        title: 'Vocabulaire du quotidien et questions',
        subtitle: 'Mots interrogatifs et expressions utiles',
        orbitTag: 'Lune Big Ben',
        durationMin: 4,
        keyPoints: [
          'Who = qui, What = quoi/quel, Where = où, When = quand, Why = pourquoi, How = comment.',
          'Pour donner son âge en anglais, on utilise le verbe BE (« I am twelve ») et non HAVE.',
        ],
        flashcards: [
          { id: 'fc-e3', front: 'Traduisez : « Où est la bibliothèque ? »', back: 'Where is the library?' },
          { id: 'fc-e4', front: 'Comment dit-on « J’ai 12 ans » en anglais ?', back: 'I am 12 years old (avec BE, jamais HAVE).' },
        ],
        questions: [
          {
            id: 'q-ev1',
            question: 'Quel mot interrogatif signifie « Pourquoi » ?',
            options: ['Where', 'When', 'Why', 'Who'],
            correctIndex: 2,
            explanation: 'Why = Pourquoi (et on répond souvent avec Because = Parce que).',
          },
          {
            id: 'q-ev2',
            question: 'Traduisez « Aujourd’hui il fait beau et ensoleillé » :',
            options: ['Today it is raining.', 'Today it is sunny and nice.', 'Yesterday it was cold.', 'Tomorrow it is windy.'],
            correctIndex: 1,
            explanation: '« Sunny » signifie ensoleillé.',
          },
        ],
      },
    ],
  },
  {
    id: 'physique-chimie',
    bankSlug: 'physique-chimie',
    name: 'Physique-Chimie',
    subtitle: 'Matière, énergie et mouvements',
    accentColor: '#60A5FA',
    glowColor: 'rgba(96, 165, 250, 0.24)',
    ringColor: 'border-blue-400/40',
    chapters: [
      {
        id: 'pc-etats-matiere',
        subjectId: 'physique-chimie',
        title: 'États de la matière et mélanges',
        subtitle: 'Solide, liquide, gaz et changements d’état',
        orbitTag: 'Lune Atome',
        durationMin: 5,
        formulaOrRule: 'Eau pure : fusion à 0 °C · ébullition à 100 °C (sous pression normale)',
        keyPoints: [
          'La matière existe principalement sous trois états : solide (forme propre), liquide (prend la forme du récipient, surface plane et horizontale) et gazeux (compressible et expansible).',
          'Un mélange homogène ne permet pas de distinguer ses constituants à l’œil nu ; un mélange hétérogène oui.',
          'Lors d’un changement d’état, la masse totale se conserve mais le volume peut changer.',
        ],
        flashcards: [
          { id: 'fc-p1', front: 'À quelle température l’eau pure gèle-t-elle sous pression normale ?', back: 'À 0 °C.' },
          { id: 'fc-p2', front: 'Comment s’appelle le passage de l’état liquide à l’état gazeux ?', back: 'La vaporisation (évaporation ou ébullition).' },
        ],
        questions: [
          {
            id: 'q-p1',
            question: 'Quel état physique de la matière possède une forme propre et un volume propre ?',
            options: ['L’état gazeux', 'L’état liquide', 'L’état solide', 'Le plasma'],
            correctIndex: 2,
            explanation: 'Un solide compact garde sa propre forme et son volume, contrairement aux liquides et aux gaz.',
          },
          {
            id: 'q-p2',
            question: 'Lorsqu’on fait fondre un glaçon de 50 g dans un verre fermé, quelle est la masse d’eau liquide obtenue ?',
            options: ['25 g', '50 g', '60 g', '0 g'],
            correctIndex: 1,
            explanation: 'Lors d’un changement d’état, la masse se conserve toujours : 50 g de glace donnent 50 g d’eau liquide.',
          },
          {
            id: 'q-p3',
            question: 'Quel mélange est homogène ?',
            options: ['Eau + sable', 'Eau + huile', 'Eau + sel dissous', 'Eau + cailloux'],
            correctIndex: 2,
            explanation: 'Le sel se dissout complètement dans l’eau : on ne distingue plus qu’une seule phase à l’œil nu.',
          },
        ],
      },
      {
        id: 'pc-energie',
        subjectId: 'physique-chimie',
        title: 'Circuits électriques et sources d’énergie',
        subtitle: 'Conducteurs, isolants et conversions d’énergie',
        orbitTag: 'Lune Volt',
        durationMin: 4,
        keyPoints: [
          'Un circuit électrique doit être fermé et comporter au moins un générateur (pile) pour qu’un courant circule.',
          'Les métaux (cuivre, fer, aluminium) sont des conducteurs ; le plastique, le verre et le bois sec sont des isolants.',
          'Les énergies renouvelables (solaire, éolienne, hydraulique) se renouvellent rapidement à l’échelle humaine.',
        ],
        flashcards: [
          { id: 'fc-p3', front: 'Le cuivre est-il un conducteur ou un isolant électrique ?', back: 'Un excellent conducteur.' },
          { id: 'fc-p4', front: 'Citez deux sources d’énergie renouvelables.', back: 'L’énergie solaire et l’énergie éolienne (ou hydraulique).' },
        ],
        questions: [
          {
            id: 'q-pe1',
            question: 'Dans un circuit électrique simple, quel composant fournit l’énergie électrique ?',
            options: ['La lampe', 'L’interrupteur', 'La pile (générateur)', 'Le fil en plastique'],
            correctIndex: 2,
            explanation: 'Le générateur (pile, batterie) met en mouvement le courant électrique dans le circuit.',
          },
          {
            id: 'q-pe2',
            question: 'Lequel de ces matériaux est un isolant électrique ?',
            options: ['Le cuivre', 'L’aluminium', 'Le plastique', 'L’argent'],
            correctIndex: 2,
            explanation: 'Le plastique ne laisse pas passer le courant électrique : on l’utilise d’ailleurs pour gainer les fils.',
          },
        ],
      },
    ],
  },
];

export function getSubjectById(id: SubjectId): PlanetSubject {
  return PLANET_SUBJECTS.find((s) => s.id === id) ?? PLANET_SUBJECTS[0];
}

export function getAllChapters(): LunarChapter[] {
  return PLANET_SUBJECTS.flatMap((s) => s.chapters);
}

export function getChapterById(chapterId: string): LunarChapter | undefined {
  return getAllChapters().find((c) => c.id === chapterId);
}

export function getAllFlashcards(): FlashcardItem[] {
  return PLANET_SUBJECTS.flatMap((subject) =>
    subject.chapters.flatMap((chapter) =>
      chapter.flashcards.map((fc) => ({
        ...fc,
        subjectId: subject.id,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      }))
    )
  );
}
