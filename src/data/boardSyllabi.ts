import type { BookOption, ClassLevel, SubjectName } from '../types/paper.ts';

type BoardBookMap = Partial<Record<ClassLevel, Partial<Record<SubjectName, BookOption[]>>>>;

/**
 * Distinct board-wise textbooks and chapters for major Indian national & state boards.
 * Boards or class/subject combinations not explicitly overridden here gracefully fall back
 * to the CBSE / NCERT core catalog in syllabus.ts.
 */
export const BOARD_SPECIFIC_BOOKS: Record<string, BoardBookMap> = {
  cisce: {
    '9': {
      Science: [
        {
          id: 'icse-9-science',
          label: 'ICSE Class 9 Science (Physics, Chemistry & Biology)',
          shortLabel: 'ICSE Science',
          chapters: [
            'Measurements and Experimentation (Physics)',
            'Motion in One Dimension & Laws of Motion (Physics)',
            'Pressure in Fluids & Atmospheric Pressure (Physics)',
            'Upthrust in Fluids, Archimedes’ Principle & Floatation',
            'Heat and Energy (Physics)',
            'Reflection of Light & Propagation of Sound Waves',
            'Current Electricity & Magnetism (Physics)',
            'The Language of Chemistry & Chemical Changes',
            'Atomic Structure and Chemical Bonding (Chemistry)',
            'The Periodic Table & Study of Gas Laws (Chemistry)',
            'Cell: The Unit of Life & Tissues (Biology)',
            'Flower, Pollination & Fertilisation (Biology)',
            'Digestive System, Skeleton & Skin (Biology)',
            'Respiratory System & Hygiene (Biology)',
          ],
        },
      ],
      Maths: [
        {
          id: 'icse-9-maths',
          label: 'ICSE Class 9 Mathematics (CISCE)',
          shortLabel: 'ICSE Maths',
          chapters: [
            'Rational and Irrational Numbers',
            'Compound Interest (Without & Using Formula)',
            'Expansions & Factorisation',
            'Simultaneous Linear Equations',
            'Indices (Exponents) & Logarithms',
            'Triangles & Congruency',
            'Isosceles Triangles, Inequalities & Mid-point Theorem',
            'Pythagoras Theorem & Rectilinear Figures',
            'Area Theorems & Circles',
            'Statistics & Frequency Polygons',
            'Mensuration (Perimeter, Area & Solids)',
            'Trigonometrical Ratios & Standard Angles',
            'Coordinate Geometry (Distance Formula)',
          ],
        },
      ],
      SST: [
        {
          id: 'icse-9-hist-civ',
          label: 'ICSE Class 9 History, Civics & Geography',
          shortLabel: 'ICSE H&C/Geo',
          chapters: [
            'The Harappan Civilisation & The Vedic Period',
            'Jainism, Buddhism & The Mauryan Empire',
            'The Sangam Age & The Age of the Guptas',
            'Medieval India: Cholas, Delhi Sultanate & Mughals',
            'Renaissance, Reformation & Industrial Revolution',
            'Our Constitution, Elections & Local Self-Government',
            'Earth as a Planet & Geographic Grid',
            'Rotation, Revolution & Structure of the Earth',
            'Landforms, Rocks, Volcanoes & Earthquakes',
            'Atmosphere, Insolation, Pressure & Humidity',
            'Hydrosphere & Natural Regions of the World',
          ],
        },
      ],
      English: [
        {
          id: 'icse-9-english',
          label: 'ICSE Treasure Chest & Julius Caesar',
          shortLabel: 'Treasure Chest',
          chapters: [
            'Julius Caesar — Act I & Act II (Drama)',
            'Bonku Babu’s Friend — Satyajit Ray (Prose)',
            'Oliver Asks for More — Charles Dickens (Prose)',
            'The Model Millionaire — Oscar Wilde (Prose)',
            'Home-coming — Rabindranath Tagore (Prose)',
            'The Boy who Broke the Bank — Ruskin Bond (Prose)',
            'The Night Mail — W. H. Auden (Poem)',
            'Skimbleshanks: The Railway Cat — T. S. Eliot (Poem)',
            'I Remember, I Remember — Thomas Hood (Poem)',
            'A Doctor’s Journal Entry — Vikram Seth (Poem)',
            'Composition, Letter Writing, Notice & Email',
            'Functional Grammar & Comprehension',
          ],
        },
      ],
      Hindi: [
        {
          id: 'icse-9-sahitya',
          label: 'ICSE Sahitya Sagar / साहित्य सागर',
          shortLabel: 'Sahitya Sagar',
          chapters: [
            'बात अठन्नी की — सुदर्शन',
            'काकी — सियारामशरण गुप्त',
            'महायज्ञ का पुरस्कार — यशपाल',
            'नेताजी का चश्मा — स्वयं प्रकाश',
            'अपना-अपना भाग्य — जैनेंद्र कुमार',
            'साखी — कबीरदास (पद्य)',
            'गिरिधर की कुण्डलियाँ (पद्य)',
            'स्वर्ग बना सकते हैं — रामधारी सिंह दिनकर',
            'वह जन्मभूमि मेरी — सोहनलाल द्विवेदी',
            'व्याकरण, निबंध एवं औपचारिक/अनौपचारिक पत्र',
          ],
        },
      ],
    },
    '10': {
      Science: [
        {
          id: 'icse-10-science',
          label: 'ICSE Class 10 Science (Concise PCB)',
          shortLabel: 'ICSE Science',
          chapters: [
            'Force, Work, Energy and Power (Physics)',
            'Machines & Refraction of Light at Plane Surfaces',
            'Refraction through a Lens & Spectrum',
            'Sound, Current Electricity & Household Circuits',
            'Electromagnetism, Calorimetry & Radioactivity',
            'Periodic Properties & Chemical Bonding (Chemistry)',
            'Acids, Bases, Salts & Analytical Chemistry',
            'Mole Concept, Stoichiometry & Electrolysis',
            'Metallurgy & Study of Compounds (HCl, NH₃, HNO₃, H₂SO₄)',
            'Organic Chemistry (ICSE)',
            'Cell Cycle, Structure of Chromosomes & Genetics',
            'Absorption by Roots, Transpiration & Photosynthesis',
            'Chemical Coordination in Plants & Circulatory System',
            'Excretory, Nervous, Endocrine & Reproductive Systems',
          ],
        },
      ],
      Maths: [
        {
          id: 'icse-10-maths',
          label: 'ICSE Class 10 Mathematics (CISCE)',
          shortLabel: 'ICSE Maths',
          chapters: [
            'Goods and Services Tax (GST)',
            'Banking (Recurring Deposit Accounts)',
            'Shares and Dividends',
            'Linear Inequations & Quadratic Equations',
            'Ratio and Proportion & Factorisation',
            'Matrices & Arithmetic/Geometric Progressions',
            'Reflection, Section Formula & Equation of a Line',
            'Similarity, Loci & Circles',
            'Mensuration (Cylinder, Cone & Sphere)',
            'Trigonometrical Identities & Heights/Distances',
            'Measures of Central Tendency & Probability',
          ],
        },
      ],
      English: [
        {
          id: 'icse-10-english',
          label: 'ICSE Treasure Chest (Class 10) & Julius Caesar',
          shortLabel: 'Treasure Chest',
          chapters: [
            'Julius Caesar — Act III, IV & V (Drama)',
            'With the Photographer — Stephen Leacock (Prose)',
            'The Elevator — William Sleator (Prose)',
            'The Girl Who Can — Ama Ata Aidoo (Prose)',
            'The Pedestrian — Ray Bradbury (Prose)',
            'The Last Lesson — Alphonse Daudet (Prose)',
            'Haunted Houses — H. W. Longfellow (Poem)',
            'The Glove and the Lions — Leigh Hunt (Poem)',
            'When Great Trees Fall — Maya Angelou (Poem)',
            'A Considerable Speck — Robert Frost (Poem)',
            'The Power of Music — Sukumar Ray (Poem)',
            'Essay, Letter, Notice, Email & Unseen Passage',
          ],
        },
      ],
    },
    '12': {
      Physics: [
        {
          id: 'isc-12-physics',
          label: 'ISC Class 12 Physics (CISCE)',
          shortLabel: 'ISC Physics',
          chapters: [
            'Electrostatics (Charges, Fields & Potential)',
            'Current Electricity & Kirchhoff’s Laws',
            'Magnetic Effects of Current and Magnetism',
            'Electromagnetic Induction & Alternating Currents',
            'Electromagnetic Waves',
            'Ray Optics and Optical Instruments',
            'Wave Optics (Interference & Diffraction)',
            'Dual Nature of Radiation and Matter',
            'Atoms and Nuclei',
            'Electronic Devices (Semiconductors & Logic Gates)',
          ],
        },
      ],
      Maths: [
        {
          id: 'isc-12-maths',
          label: 'ISC Class 12 Mathematics (Sections A, B & C)',
          shortLabel: 'ISC Maths',
          chapters: [
            'Relations, Functions & Inverse Trigonometric Functions',
            'Matrices and Determinants',
            'Continuity, Differentiability & Applications of Derivatives',
            'Indefinite & Definite Integrals',
            'Differential Equations',
            'Probability (Conditional & Bayes’ Theorem)',
            'Vectors & Three-Dimensional Geometry (Sec B)',
            'Application of Integrals (Sec B)',
            'Application of Calculus & Linear Regression (Sec C)',
            'Linear Programming (Sec C)',
          ],
        },
      ],
    },
  },

  upmsp: {
    '9': {
      Science: [
        {
          id: 'upmsp-9-vigyan',
          label: 'UP Board कक्षा 9 विज्ञान (UPMSP)',
          shortLabel: 'UP Vigyan',
          chapters: [
            'हमारे आस-पास के पदार्थ',
            'क्या हमारे आस-पास के पदार्थ शुद्ध हैं',
            'परमाणु एवं अणु',
            'परमाणु की संरचना',
            'जीवन की मौलिक इकाई (कोशिका)',
            'ऊतक',
            'गति',
            'बल तथा गति के नियम',
            'गुरुत्वाकर्षण',
            'कार्य तथा ऊर्जा',
            'ध्वनि',
            'खाद्य संसाधनों में सुधार',
          ],
        },
      ],
      Maths: [
        {
          id: 'upmsp-9-ganit',
          label: 'UP Board कक्षा 9 गणित (UPMSP)',
          shortLabel: 'UP Ganit',
          chapters: [
            'संख्या पद्धति',
            'बहुपद',
            'निर्देशांक ज्यामिति',
            'दो चरों वाले रैखिक समीकरण',
            'यूक्लिड की ज्यामिति का परिचय',
            'रेखाएँ और कोण',
            'त्रिभुज',
            'चतुर्भुज',
            'वृत्त',
            'हीरोन का सूत्र',
            'पृष्ठीय क्षेत्रफल और आयतन',
            'सांख्यिकी',
          ],
        },
      ],
      Hindi: [
        {
          id: 'upmsp-9-hindi',
          label: 'UP Board कक्षा 9 हिन्दी (UPMSP काव्य/गद्य/संस्कृत)',
          shortLabel: 'UP Hindi',
          chapters: [
            'गद्य: बात — प्रताप नारायण मिश्र',
            'गद्य: मंत्र — मुंशी प्रेमचंद',
            'गद्य: गुरु नानक देव — हजारी प्रसाद द्विवेदी',
            'गद्य: गिल्लू — महादेवी वर्मा',
            'गद्य: स्मृति — श्रीराम शर्मा',
            'गद्य: निष्ठामूर्ति कस्तूरबा — काका कालेलकर',
            'काव्य: साखी — कबीरदास',
            'काव्य: पदावली — मीराबाई',
            'काव्य: दोहे — रहीम',
            'काव्य: प्रेम-माधुरी — भारतेन्दु हरिश्चन्द्र',
            'संस्कृत खंड: वन्दना, पुरुषोत्तमः रामः, सुभाषितानि',
            'व्याकरण: रस, छन्द, अलंकार, समास एवं पत्र-लेखन',
          ],
        },
      ],
      Sanskrit: [
        {
          id: 'upmsp-9-sanskrit',
          label: 'UP Board कक्षा 9 संस्कृत (UPMSP)',
          shortLabel: 'UP Sanskrit',
          chapters: [
            'गद्यभारती: अस्माकं राष्ट्रीयप्रतीकानि',
            'गद्यभारती: आदिशङ्कराचार्यः',
            'गद्यभारती: महाकविः कालिदासः',
            'पद्यपीयूषम्: मङ्गलाचरणम् एवं नीतिनवनीतम्',
            'पद्यपीयूषम्: श्रीरामस्य पितृभक्तिः',
            'कथानाटककौमुदी: गार्गी-याज्ञवल्क्यसंवादः',
            'व्याकरण: प्रत्याहार, संधि, शब्दरूप, धातुरूप एवं अनुवाद',
          ],
        },
      ],
      English: [
        {
          id: 'upmsp-9-english',
          label: 'UP Board Class 9 English (Beehive & Moments)',
          shortLabel: 'UP English',
          chapters: [
            'The Fun They Had (Prose)',
            'The Sound of Music (Prose)',
            'The Little Girl & A Truly Beautiful Mind (Prose)',
            'My Childhood & Reach for the Top (Prose)',
            'The Road Not Taken & Wind (Poem)',
            'Rain on the Roof & No Men Are Foreign (Poem)',
            'The Lost Child & The Adventures of Toto (Suppl.)',
            'In the Kingdom of Fools & The Happy Prince (Suppl.)',
            'Unseen Passage, Grammar, Translation & Application',
          ],
        },
      ],
      SST: [
        {
          id: 'upmsp-9-sst',
          label: 'UP Board कक्षा 9 सामाजिक विज्ञान (UPMSP)',
          shortLabel: 'UP SST',
          chapters: [
            'फ्रांसीसी क्रांति एवं यूरोप में समाजवाद (इतिहास)',
            'नात्सीवाद और हिटलर का उदय (इतिहास)',
            'वन्य समाज और उपनिवेशवाद (इतिहास)',
            'भारत — आकार और स्थिति एवं भौतिक स्वरूप (भूगोल)',
            'अपवाह, जलवायु एवं जनसंख्या (भूगोल)',
            'लोकतंत्र क्या? लोकतंत्र क्यों? एवं संविधान निर्माण',
            'चुनावी राजनीति एवं लोकतांत्रिक अधिकार (नागरिक शास्त्र)',
            'पालमपुर गाँव की कहानी एवं संसाधन के रूप में लोग',
            'निर्धनता: एक चुनौती एवं भारत में खाद्य सुरक्षा',
          ],
        },
      ],
    },
    '10': {
      Hindi: [
        {
          id: 'upmsp-10-hindi',
          label: 'UP Board कक्षा 10 हिन्दी (UPMSP)',
          shortLabel: 'UP Hindi 10',
          chapters: [
            'मित्रता — आचार्य रामचन्द्र शुक्ल',
            'ममता — जयशंकर प्रसाद',
            'भारतीय संस्कृति — डॉ. राजेन्द्र प्रसाद',
            'अजन्ता — भगवतशरण उपाध्याय',
            'पद — सूरदास',
            'धनुष-भंग एवं वन-पथ पर — गोस्वामी तुलसीदास',
            'सवैये/कवित्त — रसखान',
            'भक्ति-नीति — बिहारीलाल',
            'स्वदेश-प्रेम — रामनरेश त्रिपाठी',
            'संस्कृत: वाराणसी, वीरः वीरेण पूज्यते, प्रबुद्धो ग्रामीणः',
            'काव्य सौन्दर्य के तत्व (रस, छंद, अलंकार) एवं निबंध',
          ],
        },
      ],
    },
  },

  msbshse: {
    '9': {
      Science: [
        {
          id: 'mah-9-science',
          label: 'Maharashtra Balbharati Class 9 Science & Technology',
          shortLabel: 'Balbharati Sci',
          chapters: [
            'Laws of Motion (Part I)',
            'Work and Energy (Part I)',
            'Current Electricity (Part I)',
            'Measurement of Matter (Part I)',
            'Acids, Bases and Salts (Part I)',
            'Classification of Plants (Part II)',
            'Energy Flow in an Ecosystem (Part II)',
            'Useful and Harmful Microbes (Part II)',
            'Environmental Management (Part II)',
            'Reflection of Light & Study of Sound (Part I)',
            'Carbon: An Important Element (Part I)',
            'Heredity and Variation (Part II)',
            'Life Processes in Living Organisms (Part II)',
          ],
        },
      ],
      Maths: [
        {
          id: 'mah-9-maths',
          label: 'Maharashtra Balbharati Class 9 Algebra & Geometry',
          shortLabel: 'Algebra & Geo',
          chapters: [
            'Sets (Algebra)',
            'Real Numbers (Algebra)',
            'Polynomials (Algebra)',
            'Ratio and Proportion (Algebra)',
            'Linear Equations in Two Variables (Algebra)',
            'Financial Planning & Statistics (Algebra)',
            'Basic Concepts in Geometry (Geometry)',
            'Parallel Lines & Triangles (Geometry)',
            'Quadrilaterals & Circle (Geometry)',
            'Coordinate Geometry, Trigonometry & Surface Area',
          ],
        },
      ],
      SST: [
        {
          id: 'mah-9-sst',
          label: 'Maharashtra Balbharati History, Pol. Sci. & Geography',
          shortLabel: 'Balbharati SST',
          chapters: [
            'Sources of History & India: Events after 1960',
            'India’s Internal Challenges & Economic Development',
            'Education, Empowerment of Women & Science/Tech',
            'Post World War Political Developments & India’s Foreign Policy',
            'Distributional Maps & Endogenetic / Exogenetic Movements',
            'Precipitation, Properties of Sea Water & Urbanisation',
            'Transport, Communication & Tourism (Geography)',
          ],
        },
      ],
    },
    '10': {
      Science: [
        {
          id: 'mah-10-science',
          label: 'Maharashtra SSC Class 10 Science & Technology (Part 1 & 2)',
          shortLabel: 'SSC Science',
          chapters: [
            'Gravitation (Part 1)',
            'Periodic Classification of Elements (Part 1)',
            'Chemical Reactions and Equations (Part 1)',
            'Effects of Electric Current & Heat (Part 1)',
            'Refraction of Light & Lenses (Part 1)',
            'Metallurgy, Carbon Compounds & Space Missions (Part 1)',
            'Heredity and Evolution (Part 2)',
            'Life Processes in Living Organisms I & II (Part 2)',
            'Environmental Management & Towards Green Energy (Part 2)',
            'Animal Classification & Cell Biology/Biotech (Part 2)',
            'Social Health & Disaster Management (Part 2)',
          ],
        },
      ],
      Maths: [
        {
          id: 'mah-10-maths',
          label: 'Maharashtra SSC Class 10 Mathematics (Algebra & Geometry)',
          shortLabel: 'SSC Maths',
          chapters: [
            'Linear Equations in Two Variables (Maths I)',
            'Quadratic Equations & Arithmetic Progression (Maths I)',
            'Financial Planning (GST) & Probability (Maths I)',
            'Statistics (Maths I)',
            'Similarity & Pythagoras Theorem (Maths II)',
            'Circle & Geometric Constructions (Maths II)',
            'Co-ordinate Geometry, Trigonometry & Mensuration (Maths II)',
          ],
        },
      ],
    },
  },

  bseb: {
    '10': {
      Hindi: [
        {
          id: 'bseb-10-godhuli',
          label: 'Bihar Board गोधूलि भाग 2 एवं वर्णिका (BSEB)',
          shortLabel: 'Godhuli II',
          chapters: [
            'श्रम विभाजन और जाति प्रथा — भीमराव अंबेडकर',
            'विष के दाँत — नलिन विलोचन शर्मा',
            'भारत से हम क्या सीखें — मैक्स मूलर',
            'नाखून क्यों बढ़ते हैं — हजारी प्रसाद द्विवेदी',
            'नागरी लिपि — गुणाकर मुले',
            'बहादुर — अमरकांत',
            'राम नाम बिनु बिरथे जगि जनमा — गुरुनानक (काव्य)',
            'प्रेम-अयनि श्री राधिका — रसखान (काव्य)',
            'स्वदेशी — प्रेमघन एवं भारतमाता — सुमित्रानंदन पंत',
            'वर्णिका: दही वाली मंगम्मा, ढहते विश्वास, माँ',
            'व्याकरण: संधि, समास, उपसर्ग-प्रत्यय, निबंध व पत्र',
          ],
        },
      ],
      Science: [
        {
          id: 'bseb-10-science',
          label: 'Bihar Board कक्षा 10 विज्ञान (BSEB / BTBC)',
          shortLabel: 'BSEB Science',
          chapters: [
            'प्रकाश का परावर्तन तथा अपवर्तन (भौतिकी)',
            'मानव नेत्र तथा रंगबिरंगा संसार (भौतिकी)',
            'विद्युत धारा एवं उसके चुम्बकीय प्रभाव (भौतिकी)',
            'ऊर्जा के स्रोत (भौतिकी)',
            'रासायनिक अभिक्रियाएँ एवं समीकरण (रसायन)',
            'अम्ल, क्षारक एवं लवण (रसायन)',
            'धातु एवं अधातु तथा कार्बन यौगिक (रसायन)',
            'तत्वों का आवर्त वर्गीकरण (रसायन)',
            'जैव प्रक्रम, नियंत्रण एवं समन्वय (जीव विज्ञान)',
            'जीव जनन कैसे करते हैं एवं आनुवंशिकता (जीव विज्ञान)',
          ],
        },
      ],
    },
  },

  rbse: {
    '10': {
      SST: [
        {
          id: 'rbse-10-sst',
          label: 'RBSE Class 10 Social Science (Rajasthan Board)',
          shortLabel: 'RBSE SST',
          chapters: [
            'यूरोप में राष्ट्रवाद का उदय & भारत में राष्ट्रवाद',
            'भूमंडलीकृत विश्व का बनना & औद्योगिकीकरण का युग',
            'संसाधन एवं विकास, वन, वन्यजीव एवं जल संसाधन',
            'कृषि, खनिज तथा ऊर्जा संसाधन एवं विनिर्माण उद्योग',
            'सत्ता की साझेदारी, संघवाद एवं राजनीतिक दल',
            'विकास, भारतीय अर्थव्यवस्था के क्षेत्रक, मुद्रा और साख',
            'राजस्थान का इतिहास एवं सांस्कृतिक विरासत (अतिरिक्त संदर्भ)',
          ],
        },
      ],
    },
  },

  wbbse: {
    '10': {
      Science: [
        {
          id: 'wbbse-10-science',
          label: 'West Bengal Madhyamik Physical & Life Science (WBBSE)',
          shortLabel: 'Madhyamik Sci',
          chapters: [
            'Concerns about our Environment (Physical Sci)',
            'Behaviour of Gases & Chemical Calculations',
            'Thermal Phenomena, Light & Current Electricity',
            'Atomic Nucleus & Periodic Table',
            'Ionic/Covalent Bonding, Metallurgy & Organic Chemistry',
            'Control and Coordination in Living Organisms (Life Sci)',
            'Continuity of Life & Heredity (Life Sci)',
            'Evolution, Adaptation & Environment Conservation',
          ],
        },
      ],
      Maths: [
        {
          id: 'wbbse-10-maths',
          label: 'West Bengal Madhyamik Ganit Prakash (WBBSE)',
          shortLabel: 'Ganit Prakash',
          chapters: [
            'Quadratic Equations with One Variable',
            'Simple Interest & Compound Interest',
            'Theorems Related to Circle & Tangents',
            'Right Circular Cylinder, Sphere & Cone',
            'Ratio, Proportion & Variation',
            'Quadratic Surd & Partnership Business',
            'Trigonometric Ratios, Heights & Distances',
            'Statistics (Mean, Median, Ogive, Mode)',
          ],
        },
      ],
    },
  },

  tnbse: {
    '10': {
      Science: [
        {
          id: 'tn-10-science',
          label: 'Tamil Nadu Samacheer Kalvi Class 10 Science',
          shortLabel: 'Samacheer Sci',
          chapters: [
            'Laws of Motion, Optics & Thermal Physics',
            'Electricity, Acoustics & Nuclear Physics',
            'Atoms and Molecules & Periodic Classification',
            'Solutions, Types of Chemical Reactions & Carbon Compounds',
            'Plant Anatomy, Structural Organisation of Animals',
            'Transportation in Plants & Circulation in Animals',
            'Nervous System, Plant/Animal Hormones & Reproduction',
            'Genetics, Origin of Life, Breeding & Environmental Management',
          ],
        },
      ],
      Maths: [
        {
          id: 'tn-10-maths',
          label: 'Tamil Nadu Samacheer Kalvi Class 10 Mathematics',
          shortLabel: 'Samacheer Math',
          chapters: [
            'Relations and Functions',
            'Numbers and Sequences',
            'Algebra (Matrices, Quadratic & Graphs)',
            'Geometry (Similarity, Thales & Tangents)',
            'Coordinate Geometry',
            'Trigonometry (Identities & Heights/Distances)',
            'Mensuration (Surface Area & Volume)',
            'Statistics and Probability',
          ],
        },
      ],
    },
  },

  kbpe: {
    '10': {
      Science: [
        {
          id: 'kerala-10-science',
          label: 'Kerala SCERT SSLC Class 10 Physics, Chemistry & Biology',
          shortLabel: 'SCERT SSLC',
          chapters: [
            'Effects of Electric Current & Magnetic Effect (Physics)',
            'Electromagnetic Induction & Reflection/Refraction of Light',
            'Vision and the World of Colours & Energy Management',
            'Periodic Table, Gas Laws & Mole Concept (Chemistry)',
            'Reactivity Series, Electrochemistry & Production of Metals',
            'Nomenclature of Organic Compounds & Chemical Reactions',
            'Sensations and Responses & Windows of Knowledge (Biology)',
            'Chemical Messages for Homeostasis & Genetics of the Future',
            'Paths Traversed by Life & Soldiers of Defense',
          ],
        },
      ],
    },
  },

  tsbie: {
    '10': {
      Science: [
        {
          id: 'ts-10-science',
          label: 'Telangana SCERT Class 10 Physical & Biological Science',
          shortLabel: 'TS SCERT Sci',
          chapters: [
            'Reflection of Light at Curved Surfaces & Refraction',
            'Chemical Equations, Acids/Bases/Salts & Structure of Atom',
            'Classification of Elements & Chemical Bonding',
            'Electric Current, Electromagnetism & Principles of Metallurgy',
            'Carbon and its Compounds',
            'Nutrition, Respiration, Transportation & Excretion',
            'Coordination, Reproduction, Heredity & Our Environment',
          ],
        },
      ],
    },
  },

  gseb: {
    '10': {
      Science: [
        {
          id: 'gseb-10-science',
          label: 'Gujarat Board GSEB Class 10 Science (GCERT)',
          shortLabel: 'GSEB Science',
          chapters: [
            'Chemical Reactions and Equations',
            'Acids, Bases and Salts',
            'Metals and Non-metals',
            'Carbon and its Compounds',
            'Life Processes & Control and Coordination',
            'How do Organisms Reproduce? & Heredity',
            'Light – Reflection and Refraction & Human Eye',
            'Electricity & Magnetic Effects of Electric Current',
            'Our Environment',
          ],
        },
      ],
    },
  },

  nios: {
    '10': {
      Science: [
        {
          id: 'nios-10-science',
          label: 'NIOS Secondary Class 10 Science & Technology (212)',
          shortLabel: 'NIOS Sci (212)',
          chapters: [
            'Measurement in Science and Technology',
            'Matter in Our Surroundings & Atom/Molecules',
            'Chemical Reaction, Acids/Bases/Salts & Periodic Table',
            'Motion, Force, Energy, Thermal Energy & Light',
            'Electricity, Magnetism & Sound',
            'Cell Structure, Life Processes & Control/Coordination',
            'Reproduction, Heredity, Environment & Natural Resources',
          ],
        },
      ],
    },
  },

  odisha: {
    '10': {
      Science: [
        {
          id: 'odisha-10-science',
          label: 'BSE Odisha Class 10 Physical & Life Science',
          shortLabel: 'BSE Odisha Sci',
          chapters: [
            'Chemical Reactions, Acids/Bases/Salts & Metals/Non-metals',
            'Carbon Compounds & Periodic Classification',
            'Light – Reflection/Refraction & Human Eye',
            'Electricity, Magnetic Effects & Sources of Energy',
            'Nutrition, Respiration, Transportation & Excretion (Life Sci)',
            'Control, Coordination, Reproduction & Heredity',
            'Our Environment & Management of Natural Resources',
          ],
        },
      ],
    },
  },
};

export function getBoardSpecificBooks(
  boardId: string | undefined,
  classLevel: ClassLevel,
  subject: SubjectName
): BookOption[] | undefined {
  if (!boardId || boardId === 'cbse') return undefined;
  const books = BOARD_SPECIFIC_BOOKS[boardId]?.[classLevel]?.[subject];
  return books && books.length > 0 ? books : undefined;
}
