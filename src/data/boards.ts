import type { EducationBoard } from '../types/paper';

export const DEFAULT_BOARD_ID = 'cbse';

export const INDIAN_BOARDS: EducationBoard[] = [
  // National Boards
  {
    id: 'cbse',
    name: 'CBSE — Central Board of Secondary Education',
    shortName: 'CBSE',
    category: 'National',
    region: 'All India',
    usesNcertCore: true,
    portalUrl: 'https://cbseacademic.nic.in/curriculum.html',
    patternNote:
      'Follows NCERT / NCF-SE 2023 textbooks with competency-based MCQs, short/long answers, and case-based source questions.',
  },
  {
    id: 'cisce',
    name: 'CISCE — ICSE (9–10) / ISC (11–12)',
    shortName: 'ICSE / ISC',
    category: 'National',
    region: 'All India',
    usesNcertCore: false,
    portalUrl: 'https://cisce.org/regulations-and-syllabuses/',
    patternNote:
      'Follows CISCE ICSE/ISC analytical syllabus with compulsory Section I short/structured questions and choice-based Section II descriptive questions.',
  },
  {
    id: 'nios',
    name: 'NIOS — National Institute of Open Schooling',
    shortName: 'NIOS',
    category: 'National',
    region: 'All India',
    usesNcertCore: true,
    portalUrl: 'https://www.nios.ac.in/online-course-material.aspx',
    patternNote:
      'Follows NIOS Secondary (9–10) and Senior Secondary (11–12) curriculum combining objective, very short, short, and long answer items.',
  },

  // State Boards across India (UP Board featured first)
  {
    id: 'upmsp',
    name: 'UP Board (UPMSP) — Uttar Pradesh',
    shortName: 'UP Board',
    category: 'State',
    region: 'Uttar Pradesh',
    usesNcertCore: true,
    portalUrl: 'https://upmsp.edu.in/Syllabus.html',
    patternNote:
      'Follows UPMSP NCERT-aligned syllabus (including Hindi, Sanskrit, Science, Maths, SST & English) with OMR-based objective MCQs (Section A) and descriptive theory questions.',
    syllabusNote: 'Supports both Hindi & English medium UP Board papers.',
  },
  {
    id: 'bseb',
    name: 'Bihar Board (BSEB)',
    shortName: 'Bihar Board',
    category: 'State',
    region: 'Bihar',
    usesNcertCore: true,
    portalUrl: 'https://biharboardonline.bihar.gov.in/',
    patternNote:
      'Follows BSEB / NCERT-aligned syllabus with high-weightage objective MCQs (OMR style) plus short and long descriptive answers.',
  },
  {
    id: 'rbse',
    name: 'Rajasthan Board (RBSE / BSER)',
    shortName: 'RBSE',
    category: 'State',
    region: 'Rajasthan',
    usesNcertCore: true,
    portalUrl: 'https://rajeduboard.rajasthan.gov.in/',
    patternNote:
      'Follows RBSE NCERT-based syllabus with objective, fill-in/very-short, short, long, and essay/case-based sections.',
  },
  {
    id: 'mpbse',
    name: 'Madhya Pradesh Board (MPBSE)',
    shortName: 'MP Board',
    category: 'State',
    region: 'Madhya Pradesh',
    usesNcertCore: true,
    portalUrl: 'https://mpbse.nic.in/academics.htm',
    patternNote:
      'Follows MPBSE NCERT curriculum with objective MCQs, very short, short, and long answer blueprint.',
  },
  {
    id: 'msbshse',
    name: 'Maharashtra Board (MSBSHSE — SSC / HSC)',
    shortName: 'Maharashtra Board',
    category: 'State',
    region: 'Maharashtra',
    usesNcertCore: false,
    portalUrl: 'https://www.mahahsscboard.in/',
    patternNote:
      'Follows Maharashtra State Board (Balbharati) SSC/HSC syllabus with activity-based questions, MCQs, give-reasons, and structured long answers.',
  },
  {
    id: 'gseb',
    name: 'Gujarat Board (GSEB / GSHSEB)',
    shortName: 'GSEB',
    category: 'State',
    region: 'Gujarat',
    usesNcertCore: true,
    portalUrl: 'https://www.gseb.org/',
    patternNote:
      'Follows GSEB NCERT-adapted syllabus with balanced Part A objectives and Part B descriptive questions.',
  },
  {
    id: 'wbbse',
    name: 'West Bengal Board (WBBSE / WBCHSE)',
    shortName: 'West Bengal Board',
    category: 'State',
    region: 'West Bengal',
    usesNcertCore: false,
    portalUrl: 'https://wbbse.wb.gov.in/',
    patternNote:
      'Follows West Bengal Madhyamik (WBBSE) and Higher Secondary (WBCHSE) syllabus with MCQs, very short, short, and analytical questions.',
  },
  {
    id: 'tnbse',
    name: 'Tamil Nadu State Board (TNBSE / Samacheer Kalvi)',
    shortName: 'Tamil Nadu Board',
    category: 'State',
    region: 'Tamil Nadu',
    usesNcertCore: false,
    portalUrl: 'https://www.dge.tn.gov.in/',
    patternNote:
      'Follows Tamil Nadu Samacheer Kalvi syllabus with one-mark MCQs, two-mark, four/five-mark, and detail questions.',
  },
  {
    id: 'kseab',
    name: 'Karnataka Board (KSEAB — SSLC / PUC)',
    shortName: 'Karnataka Board',
    category: 'State',
    region: 'Karnataka',
    usesNcertCore: true,
    portalUrl: 'https://kseab.karnataka.gov.in/',
    patternNote:
      'Follows Karnataka SSLC / 2nd PUC NCERT-aligned curriculum with MCQs, 1/2/3/4/5-mark structured progression.',
  },
  {
    id: 'kbpe',
    name: 'Kerala Board (KBPE / DHSE — SCERT)',
    shortName: 'Kerala Board',
    category: 'State',
    region: 'Kerala',
    usesNcertCore: false,
    portalUrl: 'https://scert.kerala.gov.in/',
    patternNote:
      'Follows Kerala SCERT SSLC / Plus One & Two competency-driven syllabus with objective, short, and analytical case questions.',
  },
  {
    id: 'tsbie',
    name: 'Telangana Board (BSE Telangana / TSBIE)',
    shortName: 'Telangana Board',
    category: 'State',
    region: 'Telangana',
    usesNcertCore: false,
    portalUrl: 'https://www.bse.telangana.gov.in/',
    patternNote:
      'Follows SCERT Telangana SSC & TSBIE Intermediate pattern with Part A descriptive and Part B objective questions.',
  },
  {
    id: 'bieap',
    name: 'Andhra Pradesh Board (BSEAP / BIEAP)',
    shortName: 'AP Board',
    category: 'State',
    region: 'Andhra Pradesh',
    usesNcertCore: true,
    portalUrl: 'https://www.bse.ap.gov.in/',
    patternNote:
      'Follows AP SCERT / NCERT-aligned SSC & Intermediate syllabus with structured very-short, short, and essay questions.',
  },
  {
    id: 'pseb',
    name: 'Punjab Board (PSEB)',
    shortName: 'PSEB',
    category: 'State',
    region: 'Punjab',
    usesNcertCore: true,
    portalUrl: 'https://www.pseb.ac.in/',
    patternNote:
      'Follows PSEB NCERT-aligned curriculum with objective MCQs, short-answer, source-based, and long-answer sections.',
  },
  {
    id: 'hbse',
    name: 'Haryana Board (HBSE / BSEH)',
    shortName: 'HBSE',
    category: 'State',
    region: 'Haryana',
    usesNcertCore: true,
    portalUrl: 'https://bseh.org.in/',
    patternNote:
      'Follows BSEH NCERT curriculum with objective MCQs, assertion-reason, short, long, and case-study questions.',
  },
  {
    id: 'ubse',
    name: 'Uttarakhand Board (UBSE)',
    shortName: 'UBSE',
    category: 'State',
    region: 'Uttarakhand',
    usesNcertCore: true,
    portalUrl: 'https://ubse.uk.gov.in/',
    patternNote:
      'Follows UBSE NCERT-based curriculum with objective, short, and descriptive long-answer questions.',
  },
  {
    id: 'hpbose',
    name: 'Himachal Pradesh Board (HPBOSE)',
    shortName: 'HPBOSE',
    category: 'State',
    region: 'Himachal Pradesh',
    usesNcertCore: true,
    portalUrl: 'https://www.hpbose.org/',
    patternNote:
      'Follows HPBOSE NCERT-aligned curriculum across Class 9–12 with MCQs and structured descriptive sections.',
  },
  {
    id: 'jac',
    name: 'Jharkhand Board (JAC)',
    shortName: 'JAC',
    category: 'State',
    region: 'Jharkhand',
    usesNcertCore: true,
    portalUrl: 'https://jac.jharkhand.gov.in/',
    patternNote:
      'Follows JAC / JCERT NCERT-based syllabus combining objective MCQs and descriptive short/long answers.',
  },
  {
    id: 'cgbse',
    name: 'Chhattisgarh Board (CGBSE)',
    shortName: 'CGBSE',
    category: 'State',
    region: 'Chhattisgarh',
    usesNcertCore: true,
    portalUrl: 'https://cgbse.nic.in/',
    patternNote:
      'Follows CGBSE / SCERT Chhattisgarh NCERT-aligned syllabus with objective, short, and long answer questions.',
  },
  {
    id: 'odisha',
    name: 'Odisha Board (BSE Odisha / CHSE)',
    shortName: 'Odisha Board',
    category: 'State',
    region: 'Odisha',
    usesNcertCore: false,
    portalUrl: 'https://www.bseodisha.ac.in/',
    patternNote:
      'Follows BSE Odisha (9–10) & CHSE Odisha (11–12) syllabus with objective MCQs and subjective long answers.',
  },
  {
    id: 'seba',
    name: 'Assam Board (ASSEB — SEBA / AHSEC)',
    shortName: 'Assam Board',
    category: 'State',
    region: 'Assam',
    usesNcertCore: true,
    portalUrl: 'https://sebaonline.org/',
    patternNote:
      'Follows Assam State School Education Board (SEBA/AHSEC) NCERT-adapted curriculum.',
  },
  {
    id: 'jkbose',
    name: 'Jammu & Kashmir Board (JKBOSE)',
    shortName: 'JKBOSE',
    category: 'State',
    region: 'Jammu & Kashmir',
    usesNcertCore: true,
    portalUrl: 'https://jkbose.nic.in/',
    patternNote:
      'Follows JKBOSE NCERT-based syllabus with objective, short, long, and case-based sections.',
  },
  {
    id: 'gbshse',
    name: 'Goa Board (GBSHSE)',
    shortName: 'Goa Board',
    category: 'State',
    region: 'Goa',
    usesNcertCore: true,
    portalUrl: 'https://www.gbshse.in/',
    patternNote:
      'Follows GBSHSE NCERT-aligned SSC & HSSC syllabus with competency-based questions.',
  },
  {
    id: 'tbse',
    name: 'Tripura Board (TBSE)',
    shortName: 'TBSE',
    category: 'State',
    region: 'Tripura',
    usesNcertCore: true,
    portalUrl: 'https://tbse.tripura.gov.in/',
    patternNote:
      'Follows TBSE NCERT-based Madhyamik & Higher Secondary syllabus.',
  },
  {
    id: 'mbse',
    name: 'Mizoram Board (MBSE)',
    shortName: 'MBSE',
    category: 'State',
    region: 'Mizoram',
    usesNcertCore: true,
    portalUrl: 'https://www.mbse.edu.in/',
    patternNote:
      'Follows MBSE HSLC & HSSLC curriculum incorporating NCERT core standards.',
  },
  {
    id: 'mbose',
    name: 'Meghalaya Board (MBOSE)',
    shortName: 'MBOSE',
    category: 'State',
    region: 'Meghalaya',
    usesNcertCore: true,
    portalUrl: 'https://www.mbose.in/',
    patternNote:
      'Follows MBOSE SSLC & HSSLC curriculum aligned with NCERT core concepts.',
  },
  {
    id: 'nbse',
    name: 'Nagaland Board (NBSE)',
    shortName: 'NBSE',
    category: 'State',
    region: 'Nagaland',
    usesNcertCore: true,
    portalUrl: 'https://nbsenl.edu.in/',
    patternNote:
      'Follows NBSE HSLC & HSSLC NCERT-aligned syllabus.',
  },
  {
    id: 'bosem',
    name: 'Manipur Board (BOSEM / COHSEM)',
    shortName: 'Manipur Board',
    category: 'State',
    region: 'Manipur',
    usesNcertCore: true,
    portalUrl: 'https://bsem.nic.in/',
    patternNote:
      'Follows BOSEM / COHSEM Manipur syllabus aligned with NCERT textbooks.',
  },
  {
    id: 'apsb',
    name: 'Arunachal Pradesh (SCERT / CBSE Pattern)',
    shortName: 'Arunachal',
    category: 'State',
    region: 'Arunachal Pradesh',
    usesNcertCore: true,
    portalUrl: 'https://ncert.nic.in/textbook.php',
    patternNote: 'Follows CBSE / NCERT syllabus adopted across Arunachal Pradesh schools.',
  },
  {
    id: 'sbse',
    name: 'Sikkim Board (SCERT / CBSE Pattern)',
    shortName: 'Sikkim',
    category: 'State',
    region: 'Sikkim',
    usesNcertCore: true,
    portalUrl: 'https://ncert.nic.in/textbook.php',
    patternNote: 'Follows CBSE / NCERT curriculum adopted across Sikkim schools.',
  },
];

export function getBoardById(boardId?: string): EducationBoard {
  return (
    INDIAN_BOARDS.find((b) => b.id === boardId) ?? INDIAN_BOARDS[0]
  );
}
