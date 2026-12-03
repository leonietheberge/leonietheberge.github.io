/**
 * Traductions anglaises (FR = données primaires, EN = ce fichier).
 * Lu par sites/tools/build-content.mjs. Si une entrée manque, le français
 * est affiché et le script le signale.
 *
 * NOTE : traductions rédigées pour les prototypes — à relire par Léonie.
 */

/** Chaînes courtes et répétées : clé = texte français exact des fichiers .md */
const dict = {
  // rôles
  "Designer d'expositions": 'Exhibition designer',
  'Scénographe': 'Scenographer',
  'Designer de produits': 'Product designer',
  'Artiste': 'Artist',
  'Hiver': 'Winter',
  'Automne': 'Fall',
  'Québec, Canada': 'Québec, Canada',

  // clients / lieux
  "Musée canadien de l'histoire": 'Canadian Museum of History',
  'Musée canadien de la guerre': 'Canadian War Museum',
  'Musée Armand-Frappier': 'Armand-Frappier Museum',
  'Port de Québec': 'Port of Québec',
  'Parcs Canada': 'Parks Canada',

  // cadres
  'Projet en équipe': 'Team project',
  'Projet solo': 'Solo project',
  'Projet en duo': 'Duo project',
  "Projet d'encan": 'Auction project',
  "Projet de fin d'études": 'Graduation project',
  'Recherche en design': 'Design research',
  'Groupe GID Design inc.': 'Groupe GID Design inc.',
  'Encan Volumique 2019': 'Encan Volumique 2019 (auction)',
  'Stage en scénographie — Alcôve-école 2022': 'Scenography internship — Alcôve-école 2022',

  // mandats
  'Conception, plan, suivi de fabrication et installation': 'Design, plans, fabrication follow-up and installation',
  'Conception, plan, suivi de fabrication et installation intérieur et extérieur': 'Design, plans, fabrication follow-up and installation, indoors and outdoors',
  'Conception, plan, modélisation, suivi de fabrication et installation': 'Design, plans, modelling, fabrication follow-up and installation',

  // légendes
  'Vue frontale': 'Front view',
  'Vitrine': 'Display case',
  'Arrangement mural': 'Wall arrangement',
  'Vue aérienne': 'Aerial view',
  'Salle immersive': 'Immersive room',
  'Sortie vers le bassin de pisciculture': 'Exit toward the fish-farming pond',
  "Comptoir d'accueil": 'Welcome desk',
  "Salle d'enregistrement et panneaux didactiques": 'Recording room and interpretive panels',
  'Boutique': 'Gift shop',
  'Identité visuelle': 'Visual identity',
  'Mur sud et ouest': 'South and west walls',
  'Maquette centrale': 'Central model',
  'Parcours installation extérieure': 'Outdoor installation trail',
  "Zone 2 : Les méthodes d'entrées dans les livres de comptes": 'Zone 2: Entry methods in the account books',
  'Zone 1 : Fondation de la caisse': 'Zone 1: Founding of the caisse',
  'Brume': 'Brume',
  "Brume avec bâtonnet d'évaporation": 'Brume with evaporation stick',
  'Texture': 'Texture',
  'Page web Simons (Version Mobile)': 'Simons web page (mobile version)',
  "Ensemble d'ustensiles à BBQ": 'BBQ utensil set',
  'Brochettes': 'Skewers',
  'Mise en contexte du panier à grillades': 'The grill basket in context',
  'CHARLIE': 'Charlie',
  'Banc_no1': 'Bench no. 1',
  'Banc_no2': 'Bench no. 2',
  'Banc_no3': 'Bench no. 3',
  "L'expérience du deuil": 'The experience of grief',
  '60 minutes': '60 minutes',
  '20 minutes': '20 minutes',
  '40 minutes': '40 minutes',
  'Affiche explicative': 'Explanatory poster',
  "Inspiration de l'esthétique d'Oki Sato": 'Inspired by the aesthetic of Oki Sato',
  'Vue arrière': 'Rear view',
  'Vue du dessus': 'Top view',
  'Interface': 'Interface',
  'Éclairage': 'Lighting',
  'Fiskars': 'Fiskars',
  'Maquettes virtuelles des manches': 'Virtual models of the handles',
  'Freewalker': 'Freewalker',
  "Développement du système d'attache de l'équipement": 'Development of the equipment attachment system',
  'Passeport de marche (endo)': 'Walking passport (inside)',
  'Passeport de marche (verso)': 'Walking passport (back)',
  'ONX': 'ONX',
  "Le type d'usager ciblé": 'The target user',
  'Prise en main': 'In hand',
  'Détails de fabrication': 'Fabrication details',
  'Pomodoro': 'Pomodoro',
  'Vue 1': 'View 1',
  'Vue 2': 'View 2',
  'Vue 3': 'View 3',
  'Déploiement': 'Unfolding',
  'Maquette de présentation': 'Presentation model',
  'Temple et socle': 'Temple and base',
  "Logo de l'entreprise": 'Company logo',
  'Concept accouchement (mauve) et concept méditation (noir)': 'Childbirth concept (purple) and meditation concept (black)',
  'Composantes électroniques': 'Electronic components',
  "Vue d'éclatement": 'Exploded view',
  'Mise à plat': 'Parts laid out',
  'Technologie à transduction osseuse': 'Bone-conduction technology',
  'Contexte': 'In context',
  'Texture de la base siliconnée': 'Texture of the silicone base',
  'Modèle méditation grand public': 'Consumer meditation model',
  'Wall Planter': 'Wall Planter',

  // œuvres — notes libres
  "Performance artistique avec l'artiste performeur Philip Després. Hommage à l'œuvre Dialogue avec l'histoire de Jean-Pierre Raynaud à la Place de Paris, Québec, Qc":
    "Performance with performance artist Philip Després. A tribute to Jean-Pierre Raynaud's Dialogue avec l'histoire at Place de Paris, Québec City",

  // CV — titres
  'Designer d\'expositions et chargée de projets': 'Exhibition designer and project manager',
  'Stagiaire en scénographie': 'Scenography intern',
  'Maîtrise en design (suspendue)': "Master's in Design (on hold)",
  'Baccalauréat en design de produits': "Bachelor's in Product Design",
  "Diplôme d'études collégiales en arts visuels": 'College diploma (DEC) in Visual Arts',
  "Mention d'excellence": 'Award of excellence',
  'Mention spéciale': 'Special mention',
  'Coup de cœur — reconnaissance par les pairs': 'Coup de cœur — peer recognition award',
  '3e place': '3rd place',
  'Le geste libéré': 'Le geste libéré',
  'Matières': 'Matières',
  'Collectif Les enfants vulnérables': 'Les enfants vulnérables (group show)',
  "Salle l'Artdoise": "Salle l'Artdoise",
  "Art-D'œuvres, confiture et confidences": "Art-D'œuvres, confiture et confidences",
  // CV — organismes
  "Musée canadien de l'histoire et Musée canadien de la guerre": 'Canadian Museum of History and Canadian War Museum',
  'Musée national des beaux-arts du Québec': 'Musée national des beaux-arts du Québec',
  'École de design, Université Laval, Québec': 'School of Design, Université Laval, Québec City',
  "Faculté d'aménagement, d'architecture, d'art et de design": "Faculté d'aménagement, d'architecture, d'art et de design, Université Laval",
  'Garneau': 'Garneau',
  "Projets d'encan": 'Auction projects',
  'Concours de vulgarisation scientifique par affiche': 'Science communication poster competition',
  // CV — notes
  "De la conception muséale à l'expérience de visite : recherche-projet des facteurs d'influence de l'espace muséal et des dispositifs expographiques sur l'expérience de visite.":
    'From museum design to the visitor experience: a research-through-design project on how museum space and exhibition devices influence the visitor experience.',
  "Excellente qualité des composantes de design du projet de fin d'études : Temple — outil non-pharmacologique d'aide à l'accouchement et à la détente.":
    'Outstanding quality of the design components of the graduation project: Temple — a non-pharmacological tool to support childbirth and relaxation.',
  'Pratique du vélo comme moyen de se véhiculer (EXA).': 'Cycling as a means of getting around (EXA).',
  "Diffuseur d'arômes thérapeutiques et horloge 2/3.": 'Therapeutic aroma diffuser and 2/3 clock.',
  'Première Expo 2022.': 'Première Expo 2022.',
};

/** Organismes du CV sans entrée explicite : la ville de Québec devient « Québec City ». */
const orgAuto = (s) => s.replace(/(^|, )Québec$/, '$1Québec City');

/** Techniques des œuvres : clé = technique en français (minuscule initiale). */
const mediums = {
  'graphite': 'graphite',
  'graphite et fusain': 'graphite and charcoal',
  'acrylique sur toile': 'acrylic on canvas',
  "technique à l'encaustique sur toile cartonnée et bois": 'encaustic on canvas board and wood',
  'plâtre, acrylique et bûche': 'plaster, acrylic and log',
  'fibre de pin, acrylique et fil de nylon': 'pine fibre, acrylic and nylon thread',
  'acier, nylon et acrylique sur bois': 'steel, nylon and acrylic on wood',
  'photographie avec acrylique, aquarelle et feutre': 'photograph with acrylic, watercolour and felt-tip pen',
  'aquarelle, feutre, acrylique, fil, pastel et graphite': 'watercolour, felt-tip pen, acrylic, thread, pastel and graphite',
  'papier, acrylique et feutre': 'paper, acrylic and felt-tip pen',
  'aquarelle, feutre et graphite': 'watercolour, felt-tip pen and graphite',
  'acrylique et coton sur panneau de bois': 'acrylic and cotton on wood panel',
  'acrylique, coton, fil et sac de plastique sur toile': 'acrylic, cotton, thread and plastic bag on canvas',
  'photographie numérique': 'digital photograph',
  'photographie': 'photograph',
  'encre de chine, graphite, pastel et crayon de bois': 'India ink, graphite, pastel and coloured pencil',
  'graphite, pastel, encre de chine et fusain': 'graphite, pastel, India ink and charcoal',
  'encre de chine et graphite': 'India ink and graphite',
  'fusain, pastel et graphite': 'charcoal, pastel and graphite',
  'pastel, craie, graphite et fusain': 'pastel, chalk, graphite and charcoal',
};

const smallBatch = (line, budget) =>
  `Integrate processes and materials early in the design in order to develop projects that are in step with production possibilities and budget considerations. Produce the technical specifications for a simple product (3D modelling and technical drawings). ${line} Plan the fabrication steps of an object rigorously and realistically. ${budget}`;

/** Projets : clé = nom du fichier .md (slug). */
const projects = {
  /* ---------------- expositions ---------------- */
  'retro': {
    title: 'Retro',
    objectives: 'Elevations, fabrication and installation follow-up.',
  },
  'sorties-des-rangs': {
    title: 'Outside the Lines',
    objectives: 'Elevations, fabrication and installation follow-up.',
  },
  'conseil-du-statut-de-la-femme': { title: '50th' },
  'port-de-quebec': {},
  'parc-cartier-brebeuf': {},
  'pandemies': { title: 'Pandemics: Humanity in the Face of the Challenge' },
  'desjardins': {
    title: '100th: 1922-2022',
    objectives:
      'Lead the museographic, communication and narrative ideation; lay out the thematic zones in the space; showcase the existing display cases; draw the floor plan; and produce sketches, elevations and modelling.',
  },
  'chemin-du-portage': {
    objectives:
      'Draw the plans and follow the fabrication of the central model; produce sketches, elevations and modelling; support the fabrication of the model.',
  },
  'alcove-ecole': {
    title: 'Healing: The Sanatorium Experience',
    mandate: 'Design and production of the exhibition Healing: The Sanatorium Experience, Alcôve-école 2022',
    collaboration:
      'Énya Kerhoas (graduating student, graduate diploma in museology), Marie-France Grondin (in-house scenographer) and Anne-Marie Bouchard (curator of modern art)',
    objectives:
      "Lead the museographic, communication and narrative ideation; support my colleague with scientific and iconographic research; create a visual identity and signage; draw the floor plan; produce sketches, elevations and 3D modelling in SketchUp; build scale models (1:16 and 1:25); produce 3D renderings in Enscape; study accessibility and visitor-experience practices; select the display cases and furniture for the gallery; and carry out a formative museum evaluation (as part of my master's project).",
  },
  'aquatica': {
    mandate: 'Exhibition concept proposal for the welcome pavilion of Parc Découverte Nature',
    description: ['Design of an exhibition proposal promoting fish farming.'],
    objectives:
      'Develop a preliminary design brief, create a visual identity, build a 3D model, prepare a realistic preliminary schedule and budget, propose a circulation plan, and produce the elevations and 3D modelling.',
  },
  'outside-the-lines': {},

  /* ---------------- produits ---------------- */
  'temple': {
    client: "Graduation project — Bachelor's in Product Design",
    distinction: "Award of excellence — Faculté d'aménagement, d'architecture, d'art et de design",
    description: [
      'Design of a non-pharmacological relaxation tool for women in labour, creating an atmosphere of intimacy to help them better manage the pain of childbirth.',
    ],
    objectives:
      "Design a range of products and services. Develop a company with its business model and visual identity. Develop and justify a product's technical development: its components and assemblies, as well as the materials and processes chosen. Understand the complete manufacturing sequence, from idea to market, of an industrially manufactured product.",
  },
  'brume': {
    description: [
      'Design of a product brought to market for the partner La Fabrique 1840 by La Maison Simons. Developed as part of the Encan Volumique 2019 fundraising initiative at the Musée national des beaux-arts du Québec.',
    ],
    objectives: smallBatch('Think through the small-batch production of 24 vases.', 'Manage a fabrication budget and delivery logistics.'),
  },
  'charlie': {
    description: ['Design of street furniture suited to a public square, comprising a light fixture and benches with an adaptable layout.'],
    objectives:
      'Create an outdoor furniture system for public spaces that fosters mobility, safety and community life. Identify relevant design criteria (functional, technical and economic). Develop a flexible solution.',
  },
  'freewalker': {
    description: [
      'Design of a system that promotes walking during respiratory care, integrating a monitored oxygen-therapy device and a walking program.',
    ],
    objectives: 'Make walking in care settings more accessible and enjoyable. Break down the stigma around walking during respiratory care.',
  },
  'camper': {
    description: [
      'Design of a set of barbecue cooking tools in keeping with the brand DNA of Camper inc., including a wok-inspired grill basket, skewers with a skewer rack, and a pair of tongs.',
    ],
    objectives:
      "An exercise in exploration and refinement aimed at designing a family of three innovative products that opens up a new market segment. Building the most coherent understanding possible of the assigned brand's universe, considering its syntactic, semantic and pragmatic dimensions.",
  },
  'exa': {
    distinction: 'Special mention — Garneau',
    description: ['Design of a bicycle computer with navigation maps and built-in lights.'],
    objectives:
      "Make cycling accessible and enjoyable, to encourage its use in people's daily activities, so that the bicycle is seen as a functional and practical way of getting around — on a par with the car or public transit — and becomes part of more people's lives.",
  },
  'deux-tiers': {
    distinction: 'Coup de cœur — peer recognition award (2/3 clock)',
    description: ['Redefining an ordinary marker of space and time — a clock — to create an object of contemplation.'],
    objectives:
      'Push the ideas developed for an assigned product further, with a view to optimization, refinement and the pursuit of quality within a final iteration phase.',
  },
  'aromatherapie': {
    title: 'Aromatherapy',
    distinction: 'Coup de cœur — peer recognition award (therapeutic aroma diffuser)',
    description: [
      'Development of two aromatherapy products for an auction-style fundraising event.',
      "The first project is a simple, zero-waste tool that complements medical care for children. Aromatherapy is used to its full potential through a removable pouch built into the toy: three or four drops of essential oil are placed on an interchangeable pad that diffuses scents effectively and can easily be washed. The toy also includes a teething ring to meet the child's needs.",
      'The second project is a diffuser for essential oils or diffuser liquid that needs neither a heat source nor disposable wooden reeds. The unglazed face absorbs the liquid from the vessel and releases the chosen fragrance into the air. As the liquid is absorbed, a gradient of deep orange tones appears on the face, since the clay naturally darkens as it becomes damp. Once the vessel is empty, the face shows the same visual effect again as it dries, signalling that the vessel is ready to be cleaned or refilled.',
    ],
    objectives: smallBatch('Think through the small-batch production of an object.', 'Manage a fabrication budget.'),
  },
  'fiskars': {
    description: ['Design of a bonsai care kit with interchangeable blades for the cutting-tool company Fiskars.'],
    objectives:
      "Approach product design for a real company by studying its brand image, business model and product portfolio, and translate the elements of the brand — the company's DNA — into the design of a new product or product line. Understand a product's technical development: its components and assemblies, as well as the materials and processes chosen for each. Understand the complete manufacturing sequence, from idea to market, of an industrially manufactured product.",
  },
  'onx': {
    description: ['Fabrication of the outer shell of a Bluetooth speaker inspired by street life and street art.'],
    objectives:
      'Develop creativity and sensitivity to textures, colours and the formal composition of objects. Understand the impact of colour and texture on how objects are perceived, dissect a manufactured product to better understand its configuration, and develop a formal language that is sensitive and consistent with its context.',
  },
  'pomodoro': {
    description: ['Fabrication of an interactive, portable, gravity-driven learning tool based on the Pomodoro technique.'],
    objectives:
      'Explore, become familiar with and translate sensory elements into the design of objects — in other words, be able to analyze abstract concepts and draw from them a concrete visual interpretation that can stimulate creativity and sharpen aesthetic sensibility.',
  },
  'suar': {
    description: [
      'A stool of contemporary inspiration that blends into a wide variety of residential settings. Its base provides a volume that can hold various objects such as shoes, books or even bags — an addition that makes the standard stool more versatile.',
    ],
    objectives:
      'Design and build a credible, functional stool prototype. Explore the material and its shaping, structural elements and joinery.',
  },
  'wallplanter': {
    description: [
      'Fabrication of an urban kitchen garden suited to a busy residential setting such as the kitchen. It uses passive, capillary-action hydroponics and a magnetic system built into the base of the product.',
    ],
    objectives:
      "Frame one or more design problems in order to propose a concept that meets users' needs, taking into account the various constraints they may face — limited or suspended space, seasonal equipment to store, going away on vacation, variable physical and chemical conditions (light, humidity, seasons), and so on.",
  },
  'deuil': {
    title: 'The Experience of Grief Through Materiality',
    description: [
      'Data collected through a scientific approach, anchored in a design strategy that brings innovative solutions to the relationships with material things that arise during the experience of grief.',
    ],
    objectives: 'Convey the full process carried out around a design problem.',
  },
};

const about = {
  presentation: [
    'Léonie Théberge — exhibition designer, scenographer, product designer and artist based in Québec. Museography, scenography and product design.',
    'Scenographer at the Canadian Museum of History and the Canadian War Museum — exhibition designer, product designer and artist.',
  ],
  statement:
    "Design is founded on a culture of transforming and improving the issues facing today's society — issues that lie at the intersection of people and the material environment.",
  bio: [
    'Born in 1998, Léonie Théberge showed a keen curiosity for creativity from an early age. She began her artistic practice in earnest as a teenager, with photography as her first means of expression, then completed a college diploma (DEC) in visual arts at Cégep de Sainte-Foy (class of 2015-2017).',
    'Working through the fundamentals of drawing, painting, sculpture and digital media, she developed and refined three principles for a successful artistic approach: conceptualization, technical mastery and expression. It is through these principles that she seeks to express her fragility in works that are mostly abstract.',
    "Her approach evolved as she studied product design at Université Laval, where the use of raw materials and textures came to influence her work. She then turned to museography and scenography — from a master's in design (research on the visitor experience) to the galleries of the Canadian Museum of History and the Canadian War Museum.",
  ],
};

const art = {
  statementTitle: 'Artist statement',
  quote: 'I turn to abstraction to explore my personal flaws, which take material form in the fragility of my works.',
  statement: [
    'My artistic practice rests essentially on the use of abstraction as an outlet. I create works in which I lay out my fears, my thoughts and my inner life, and in which I try to understand my identity. It is human idiosyncrasy, and the weakness within oneself, that I strive to explore in order to better make them my own. This interest in my own fragility, and in what troubles me, is to my mind an authentic way of grasping the vulnerability of our society and of offering it a candid window onto the ills that inhabit it.',
    'Inevitably, we are not always the best of ourselves — all the more so now that performance and comparison have become an integral part of daily life. That is why I believe that celebrating human delicacy is more revealing, and more relevant, than putting our strengths on display.',
    'I search for myself through my impulses. Again and again I draw lines and strokes that resemble one another, made spontaneously, on impulse. I explore that momentum through drawing. I identify with these crossings of lines and this play of drawn curves, because to my eyes they reveal something that escapes me and yet is intrinsically part of me. I turn to abstraction to explore my personal flaws, which take material form in the fragility of my works.',
    'I use a range of materials that, to me, are bound up with fragility: plaster; tissue, tracing and rice paper; acetate. These crumbly, light and easily altered materials give physical expression to a certain inner sensitivity.',
    "I am influenced by a blend of many artistic genres, such as abstract expressionism, romanticism and matter painting, and I remain open to others in order to create work that is ever more personal and evocative. Art is open-mindedness: as long as the artist's work creates a bond with the viewer, the finished piece is, in my eyes, a success.",
  ],
  manifestoTitle: 'Hêkó — Manifesto',
  manifestoSubtitle: 'Collective — 2016',
  manifesto: [
    "To see humankind in all its moods, its questioning and its deepest desires, each through a vision of one's own — that, for us, is the most beautiful thing art has to offer.",
    'Our group seeks to sow an echo in the deepest reaches of human thought through an alliance of beauty and intensity. When viewers set eyes on our work, we want them to feel called upon, directly or indirectly — even desired, and swept up into a universe other than reality.',
    'A blend of classicism and romanticism, of a modern style holding only the elements essential to its evocation and a passion for the intangible, our art is powerful in its interpretation and delicate in its application.',
    'It places particular importance on what a work evokes, beyond its power to represent. Technique must serve the creative intent, but technical mastery is not among our first concerns. The message holds special meaning for us, as do the creative process, reflection, the personal approach and the singularity of each artistic creation. Technique enriches the message, and without it the work is incomplete.',
    'Our group uses art as an escape, as a means of expression for voicing our opinions in visual form. Art is a canvas on which to release the unspoken — without leaving the viewer baffled, and without handing over the full meaning of a work.',
    'The purpose of our group is to use art as a way of reaching each individual personally, and as a universal rallying point between human beings.',
  ],
};

export default { dict, orgAuto, mediums, projects, about, art };
