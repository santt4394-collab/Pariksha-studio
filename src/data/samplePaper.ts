import type { QuestionPaper } from '../types/paper';

export const SAMPLE_QUESTION_PAPER: QuestionPaper = {
  id: 'sample-cbse-10-sci-40',
  paperTitle: 'Periodic Assessment — Light: Reflection and Refraction',
  boardSubtitle: 'CBSE Pattern · NCERT Curriculum (Sample Template)',
  subjectCode: '086',
  classLevel: '10',
  subject: 'Science',
  chapter: 'Light – Reflection and Refraction',
  customTopic: 'Mirror & Lens Numericals, Ray Diagrams',
  language: 'English',
  difficulty: 'Medium',
  timeAllowed: '1 Hr 30 Min',
  maxMarks: 40,
  createdAt: '2026-12-26T00:00:00.000Z',
  isSample: true,
  generalInstructions: [
    'This question paper comprises four sections: A, B, C, and D. All sections are compulsory.',
    'Section A consists of 10 Multiple Choice Questions (MCQs) carrying 1 mark each.',
    'Section B consists of 5 Short Answer questions carrying 2 marks each.',
    'Section C consists of 3 Long Answer questions carrying 4 marks each. Internal choice is provided in one question.',
    'Section D consists of 2 Case-Based / Source-Based integrated questions carrying 4 marks each.',
  ],
  sections: [
    {
      code: 'A',
      title: 'Section A — Multiple Choice Questions',
      instruction: 'Choose the single best option for each question.',
      marksSummary: '10 × 1 = 10 Marks',
      type: 'MCQ',
      questions: [
        {
          number: 1,
          marks: 1,
          question:
            'An object is placed at a distance of 20 cm in front of a convex mirror of focal length 10 cm. The image formed will be:',
          options: [
            '(a) Real, inverted and diminished',
            '(b) Virtual, erect and diminished',
            '(c) Virtual, erect and enlarged',
            '(d) Real, inverted and same size',
          ],
          correctOption: '(b)',
          answer:
            '(b) Virtual, erect and diminished. A convex mirror always forms a virtual, erect, and diminished image behind the mirror.',
        },
        {
          number: 2,
          marks: 1,
          question:
            'The refractive index of diamond is 2.42. What is the speed of light in diamond if speed of light in vacuum is 3 × 10⁸ m/s?',
          options: [
            '(a) 1.24 × 10⁸ m/s',
            '(b) 2.42 × 10⁸ m/s',
            '(c) 3.00 × 10⁸ m/s',
            '(d) 7.26 × 10⁸ m/s',
          ],
          correctOption: '(a)',
          answer:
            '(a) 1.24 × 10⁸ m/s. Using n = c / v, v = (3 × 10⁸) / 2.42 ≈ 1.24 × 10⁸ m/s.',
        },
        {
          number: 3,
          marks: 1,
          question: 'Which spherical mirror is preferred as a rear-view mirror in vehicles?',
          options: [
            '(a) Concave mirror',
            '(b) Plane mirror',
            '(c) Convex mirror',
            '(d) Parabolic mirror',
          ],
          correctOption: '(c)',
          answer:
            '(c) Convex mirror, because it gives an erect image and offers a much wider field of view.',
        },
        {
          number: 4,
          marks: 1,
          question: 'The SI unit of power of a lens is:',
          options: ['(a) Metre', '(b) Centimetre', '(c) Dioptre', '(d) Watt'],
          correctOption: '(c)',
          answer: '(c) Dioptre (D), where 1 D = 1 m⁻¹.',
        },
        {
          number: 5,
          marks: 1,
          question:
            'When a ray of light passes obliquely from air into a glass slab, it bends:',
          options: [
            '(a) Away from the normal',
            '(b) Towards the normal',
            '(c) Along the surface',
            '(d) Without any deviation',
          ],
          correctOption: '(b)',
          answer:
            '(b) Towards the normal, since glass is optically denser than air and light slows down inside glass.',
        },
        {
          number: 6,
          marks: 1,
          question:
            'If a concave mirror forms a real image of the same size as the object, where is the object placed?',
          options: [
            '(a) At infinity',
            '(b) Between F and P',
            '(c) At the centre of curvature C',
            '(d) At the principal focus F',
          ],
          correctOption: '(c)',
          answer:
            '(c) At the centre of curvature C. Magnification m = −1, producing a real, inverted image of equal size at C.',
        },
        {
          number: 7,
          marks: 1,
          question: 'A lens of power −2.5 D has a focal length of:',
          options: ['(a) +40 cm', '(b) −40 cm', '(c) +25 cm', '(d) −25 cm'],
          correctOption: '(b)',
          answer: '(b) −40 cm. f = 1/P = 1/(−2.5) = −0.4 m = −40 cm (concave lens).',
        },
        {
          number: 8,
          marks: 1,
          question:
            'The linear magnification produced by a convex lens is +2. The image is:',
          options: [
            '(a) Real and inverted',
            '(b) Virtual and erect',
            '(c) Same size as object',
            '(d) Formed at focus',
          ],
          correctOption: '(b)',
          answer:
            '(b) Virtual and erect. A positive magnification indicates an erect, virtual image; |m| > 1 means enlarged.',
        },
        {
          number: 9,
          marks: 1,
          question: 'For a spherical mirror, the relation between radius of curvature (R) and focal length (f) is:',
          options: ['(a) R = f / 2', '(b) R = f', '(c) R = 2f', '(d) R = 4f'],
          correctOption: '(c)',
          answer: '(c) R = 2f (valid for mirrors of small aperture).',
        },
        {
          number: 10,
          marks: 1,
          question:
            'In Snell’s law of refraction (sin i / sin r = constant), the ratio depends on:',
          options: [
            '(a) Shape of the container',
            '(b) Pair of media and colour of light',
            '(c) Intensity of the light beam',
            '(d) Angle of reflection only',
          ],
          correctOption: '(b)',
          answer:
            '(b) Pair of media and colour (wavelength) of light.',
        },
      ],
    },
    {
      code: 'B',
      title: 'Section B — Short Answer Questions',
      instruction: 'Answer each question concisely in 40–60 words with proper formulas/units.',
      marksSummary: '5 × 2 = 10 Marks',
      type: 'Short Answer',
      questions: [
        {
          number: 11,
          marks: 2,
          question: 'State the two laws of refraction of light.',
          answer:
            '1. The incident ray, the refracted ray, and the normal at the point of incidence all lie in the same plane. 2. For a given pair of media and colour of light, the ratio of sine of angle of incidence to sine of angle of refraction is constant (sin i / sin r = n₂₁, Snell’s law).',
          markingPoints: ['First law stated clearly (1 mark)', 'Snell’s law formula & statement (1 mark)'],
        },
        {
          number: 12,
          marks: 2,
          question:
            'Find the focal length of a convex mirror whose radius of curvature is 32 cm. Also state the nature of its focus.',
          answer:
            'Given R = +32 cm. Using f = R / 2 = +32 / 2 = +16 cm. The focus of a convex mirror is virtual and lies behind the mirror.',
          markingPoints: ['Formula and substitution f = +16 cm (1 mark)', 'Nature: virtual focus behind mirror (1 mark)'],
        },
        {
          number: 13,
          marks: 2,
          question:
            'Why does a pencil partly immersed in water appear bent at the air-water interface?',
          answer:
            'Rays of light travelling from the submerged part of the pencil bend away from the normal when they pass from optically denser water to rarer air. To the observer, the rays appear to diverge from a shallower point, making the pencil look bent and raised.',
          markingPoints: ['Refraction from denser to rarer medium (1 mark)', 'Apparent shift explanation (1 mark)'],
        },
        {
          number: 14,
          marks: 2,
          question:
            'Define absolute refractive index of a medium. Why does it have no unit?',
          answer:
            'Absolute refractive index n = c / v, the ratio of the speed of light in vacuum (c) to the speed of light in the medium (v). Since it is a ratio of two identical physical quantities (speeds), the units cancel out, making it dimensionless.',
          markingPoints: ['Definition and formula n = c/v (1 mark)', 'Reason for no unit (1 mark)'],
        },
        {
          number: 15,
          marks: 2,
          question:
            'Two thin lenses of power +3.5 D and −1.5 D are placed in contact. Find the net power and focal length of the combination.',
          answer:
            'Net power P = P₁ + P₂ = +3.5 + (−1.5) = +2.0 D. Focal length f = 1 / P = 1 / 2.0 = +0.5 m = +50 cm (converging combination).',
          markingPoints: ['Net power P = +2.0 D (1 mark)', 'Focal length f = +50 cm (1 mark)'],
        },
      ],
    },
    {
      code: 'C',
      title: 'Section C — Long Answer Questions',
      instruction: 'Show step-by-step calculations, sign convention, and clear conclusions.',
      marksSummary: '3 × 4 = 12 Marks',
      type: 'Long Answer',
      questions: [
        {
          number: 16,
          marks: 4,
          question:
            'An object 4 cm in size is placed at 25 cm in front of a concave mirror of focal length 15 cm. At what distance from the mirror should a screen be placed to obtain a sharp image? Find the nature and size of the image.',
          internalChoice:
            'A concave mirror produces a three times magnified real image of an object placed at 10 cm in front of it. Find the position of the image and the focal length of the mirror.',
          answer:
            'Given: h = +4 cm, u = −25 cm, f = −15 cm. By mirror formula: 1/v = 1/f − 1/u = (−1/15) − (−1/25) = (−5 + 3)/75 = −2/75 ⇒ v = −37.5 cm. Screen should be placed 37.5 cm in front of the mirror. Magnification m = −v/u = −(−37.5)/(−25) = −1.5. Image height h′ = m × h = −1.5 × 4 = −6 cm. Nature: real, inverted, and enlarged (6 cm tall).',
          markingPoints: [
            'Correct sign convention (0.5 mark)',
            'Mirror formula & v = −37.5 cm (1.5 marks)',
            'Magnification and h′ = −6 cm (1.5 marks)',
            'Nature of image (0.5 mark)',
          ],
        },
        {
          number: 17,
          marks: 4,
          question:
            'A 2 cm tall object is placed perpendicular to the principal axis of a convex lens of focal length 10 cm. The distance of the object from the lens is 15 cm. Find the position, nature, and size of the image.',
          answer:
            'Given: h = +2 cm, f = +10 cm, u = −15 cm. Using lens formula: 1/v = 1/f + 1/u = (1/10) + (−1/15) = (3 − 2)/30 = +1/30 ⇒ v = +30 cm. Magnification m = v/u = 30/(−15) = −2. Height h′ = m × h = −2 × 2 = −4 cm. The image is formed 30 cm on the other side of the lens and is real, inverted, and enlarged.',
          markingPoints: [
            'Lens formula & sign convention (1 mark)',
            'Image distance v = +30 cm (1 mark)',
            'Size h′ = −4 cm (1 mark)',
            'Nature: real, inverted, enlarged (1 mark)',
          ],
        },
        {
          number: 18,
          marks: 4,
          question:
            'Explain lateral displacement in a rectangular glass slab. State four factors on which lateral displacement depends.',
          answer:
            'When a ray of light passes through a parallel-sided glass slab, the emergent ray is parallel to the original incident ray but shifted sideways. This perpendicular shift between the incident ray extended and the emergent ray is called lateral displacement. It depends on: (1) Thickness of the glass slab, (2) Angle of incidence, (3) Refractive index of the glass, and (4) Wavelength (colour) of incident light.',
          markingPoints: [
            'Clear definition of lateral displacement (1.5 marks)',
            'Parallel nature of emergent ray noted (0.5 mark)',
            'Four correct factors listed (2 marks)',
          ],
        },
      ],
    },
    {
      code: 'D',
      title: 'Section D — Case-Based / Source-Based Questions',
      instruction: 'Read each passage carefully and answer the sub-questions that follow.',
      marksSummary: '2 × 4 = 8 Marks',
      type: 'Case-Based',
      questions: [
        {
          number: 19,
          marks: 4,
          passage:
            'A dentist uses a small mirror mounted on a handle to inspect a patient’s molar teeth carefully. When the mirror is held very close to the tooth, the dentist sees a larger, upright image inside the mirror surface, which helps detect cavities clearly. Similarly, solar cookers and shaving mirrors rely on the same family of curved reflecting surfaces.',
          question: 'Based on the passage above, answer the following:',
          subQuestions: [
            {
              label: '(i)',
              text: 'Which type of mirror does the dentist use?',
              marks: 1,
              answer: 'Concave mirror.',
            },
            {
              label: '(ii)',
              text: 'Where is the tooth positioned relative to the pole (P) and focus (F) of the mirror?',
              marks: 1,
              answer: 'Between the pole (P) and the principal focus (F).',
            },
            {
              label: '(iii)',
              text: 'State the nature and orientation of the image observed by the dentist.',
              marks: 1,
              answer: 'Virtual, erect (upright), and magnified.',
            },
            {
              label: '(iv)',
              text: 'If the mirror has focal length 5 cm, suggest a suitable distance from the tooth to obtain this image.',
              marks: 1,
              answer: 'Any distance less than 5 cm (e.g., 3 cm).',
            },
          ],
          answer: 'Refer to sub-question answers (i)–(iv) above.',
        },
        {
          number: 20,
          marks: 4,
          passage:
            'A student conducts an optical bench experiment using a converging lens to focus sunlight onto a sheet of black paper. A bright, sharp spot forms at 15 cm from the optical centre of the lens, and the paper begins to char after a short while. The student then replaces the lens with another lens that produces a sharp image of a distant window at 25 cm.',
          question: 'Based on the passage above, answer the following:',
          subQuestions: [
            {
              label: '(i)',
              text: 'What is the focal length of the first lens?',
              marks: 1,
              answer: 'f₁ = +15 cm (0.15 m).',
            },
            {
              label: '(ii)',
              text: 'Calculate the power of the second lens in dioptres.',
              marks: 1,
              answer: 'f₂ = +0.25 m ⇒ P₂ = 1 / 0.25 = +4.0 D.',
            },
            {
              label: '(iii)',
              text: 'Which of the two lenses bends parallel light rays more strongly? Give reason.',
              marks: 1,
              answer:
                'The first lens (15 cm focal length), because shorter focal length corresponds to higher optical power (+6.67 D vs +4.0 D).',
            },
            {
              label: '(iv)',
              text: 'Name the type of image formed when sunlight is focused onto the paper.',
              marks: 1,
              answer: 'Real, inverted, and highly diminished (point-sized) image.',
            },
          ],
          answer: 'Refer to sub-question answers (i)–(iv) above.',
        },
      ],
    },
  ],
};
