/* ==========================================================================
   SITE CONTENT — the ONE file that holds everything you can edit.

   HOW TO EDIT
   · Easiest: open the site, use the small "Edit" link in the footer (Edit Mode) and fill in the forms.
   · Or edit this file directly. Each block below is one section of the site:
       SITE            name, headline, email, phone, LinkedIn, CV file
       ABOUT           biography / introduction / ambitions
       CHAPTERS        the three city pages (subtitle, intro, place)
       EDUCATION       high school, universities       (chapter: istanbul | lille | paris)
       EXPERIENCES     internships and jobs            (array order = display order)
       PROJECTS        case studies (Brief / Challenge / Strategy / Execution / Outcome …)
       SKILLS · LANGUAGES · ACHIEVEMENTS · CERTIFICATIONS
       LOGOS           one slot per organisation (file path)
       PHOTOS          the photographs on the city pages (file path)
   · A field left as "" (or an empty list) is simply NOT shown on the website: no placeholders ever appear.
   · Set  hidden: true  on an education / experience / project to hide it without deleting it.
   Nothing here is invented: facts come from your LinkedIn profile PDF and your own briefs.
   ========================================================================== */

var TBC = "[INFORMATION TO COMPLETE]";   // kept only so text you type with this marker is highlighted

var SITE = {
  name: "Selin Kaya",
  title: "Selin Kaya — Portfolio",
  description:
    "Portfolio of Selin Kaya: International Assistant Account Executive at Publicis Conseil (Renault international account), Master's student at Cnam.",
  headline: "International Assistant Account Executive at Publicis Conseil, and Master's student at Cnam.",
  location: "Greater Paris Metropolitan Region",
  contact: {
    linkedin: "https://www.linkedin.com/in/selkay00",
    email: "kayaselin776@gmail.com",
    phone: "",                      // e.g. "+33 6 00 00 00 00" — hidden until you add it
  },
  /* CV: put your PDF in assets/cv/ and set e.g. "assets/cv/Selin-Kaya-CV.pdf".
     While empty, the "Download my CV" button opens the print dialog so you can save the page as a PDF. */
  cvFile: "",
  cvName: "",   // original file name of the uploaded CV (shown in Edit Mode)
};

/* --------------------------------------------------------------------------
   PORTAL ZONES — which band of the illustration opens which chapter (do not edit casually).
   Listed in chapter order so keyboard Tab follows Istanbul → Lille → Paris.
   -------------------------------------------------------------------------- */
var ZONES = [
  { id: "istanbul", box: { x: 14.3, y: 55.0, w: 71.4, h: 15.0 }, plaque: { x: 50, y: 69.7 }, crop: "assets/images/scene-istanbul.webp", pos: "50% 50%" },
  { id: "lille",    box: { x: 17.0, y: 36.8, w: 66.8, h: 18.0 }, plaque: { x: 50, y: 54.6 }, crop: "assets/images/scene-lille.webp",    pos: "50% 50%" },
  { id: "paris",    box: { x: 22.3, y: 9.3,  w: 56.2, h: 27.4 }, plaque: { x: 50, y: 36.4 }, crop: "assets/images/scene-paris.webp",    pos: "50% 40%" },
];

/* --------------------------------------------------------------------------
   CHAPTERS
   -------------------------------------------------------------------------- */
var CHAPTERS = {
  istanbul: {
    numeral: "I", city: "Istanbul", subtitle: "",
    intro: "",
    theme: "istanbul", place: "Istanbul, Türkiye", coords: "41.0082° N, 28.9784° E",
  },
  lille: {
    numeral: "II", city: "Lille", subtitle: "",
    intro: "",
    theme: "lille", place: "Lille, France", coords: "50.6292° N, 3.0573° E",
  },
  paris: {
    numeral: "III", city: "Paris", subtitle: "",
    intro: "",
    theme: "paris", place: "Paris, France", coords: "48.8566° N, 2.3522° E",
  },
};

/* --------------------------------------------------------------------------
   EDUCATION   (source: LinkedIn profile)
   -------------------------------------------------------------------------- */
var EDUCATION = [
  {
    chapter: "istanbul", logo: "pierre-loti",
    school: "Lycée Français Pierre Loti d'Istanbul", degree: "",
    dates: "September 2008 – April 2023", location: "Istanbul, Türkiye", notes: "",
  },
  {
    chapter: "istanbul", logo: "besiktas-sanat",
    school: "Beşiktaş Sanat Merkezi", degree: "Drama and Theatre Arts",
    dates: "April 2018 – April 2019", location: "Istanbul, Türkiye", notes: "",
  },
  {
    chapter: "lille", logo: "univ-lille",
    school: "Université de Lille", degree: "Bachelor's degree, Info-Com (Information and Communication)",
    dates: "September 2023 – June 2026", location: "Lille, France", notes: "",
  },
  {
    chapter: "paris", logo: "cnam",
    school: "Conservatoire national des arts et métiers (Cnam)",
    degree: "Master's degree, Communication, Innovation, Médiations, Études (CIME)",
    dates: "August 2026 – June 2028", location: "Paris, France", notes: "",
  },
];

/* --------------------------------------------------------------------------
   EXPERIENCES   (source: LinkedIn profile). Array order = display order on each chapter.
   -------------------------------------------------------------------------- */
var EXPERIENCES = [
  {
    id: "kafa", logo: "kafa", chapter: "istanbul", kind: "Internship",
    company: "KAFA TV", role: "Brand Partnerships Intern",
    dates: "June 2026 – July 2026", location: "Istanbul, Türkiye",
    summary: "Found potential brand partners for Kafa's media channels and helped develop advertising ideas and proposals. Also supported the creation and placement of advertorials on the YouTube channel that matched both the brand's tone and Kafa's media style.",
    responsibilities: [],
    skills: ["Brand partnerships", "Advertising proposals", "Advertorials"],
  },
  {
    id: "tribal", logo: "tribal", chapter: "istanbul", kind: "Internship",
    company: "Tribal Worldwide Istanbul", role: "Intern, Creative Team",
    dates: "April 2026 – May 2026", location: "Istanbul, Türkiye",
    summary: "Internship at the Istanbul office of Tribal Worldwide, supporting digital marketing and advertising campaigns for local and international clients.",
    responsibilities: [
      "Assisted in the development and execution of digital marketing and advertising campaigns for local and international clients",
      "Conducted market and competitor research to support campaign planning and strategic decision-making",
      "Collaborated with creative, account management and strategy teams on client projects",
      "Contributed to content planning, campaign monitoring and performance reporting",
      "Gained hands-on experience in integrated marketing communications, brand strategy and agency operations",
    ],
    skills: ["Digital marketing", "Market research", "Campaign monitoring", "Agency operations"],
  },
  {
    id: "arcelik", logo: "arcelik", chapter: "istanbul", kind: "Internship",
    company: "Arçelik Global", role: "Intern, Digital Marketing",
    dates: "August 2023", location: "Istanbul, Türkiye",
    summary: "A week-long internship at the Arçelik headquarters, within the digital marketing office. I immersed myself in the role of a Digital Marketing Director and gained insights into marketing strategies.",
    responsibilities: [], skills: ["Digital marketing", "Marketing strategy"],
  },
  {
    id: "ng", logo: "ng-iletisim", chapter: "istanbul", kind: "Internship",
    company: "NG İletişim", role: "Intern",
    dates: "July 2022", location: "Istanbul, Türkiye",
    summary: "A one-month internship at an advertising agency. I learned administrative tasks (data entry, filing, archiving, document scanning), wrote meeting reports, assisted an employee and supported the communication team in setting up press relations for the launch of a new product.",
    responsibilities: [], skills: ["Press relations", "Adaptability", "Initiative"],
  },
  {
    id: "ptot", logo: "ptot-film", chapter: "istanbul", kind: "Internship",
    company: "PTOT Film", role: "Intern",
    dates: "June 2022", location: "Istanbul, Türkiye",
    summary: "A one-week internship at a production agency: I experienced a commercial shoot, took part in the set installation and the actor's caravan setup, and learned about the legal document process for all employees.",
    responsibilities: [], skills: ["Film production", "Commercial shoot"],
  },
  {
    id: "passculture", logo: "pass-culture", chapter: "lille", kind: "Ambassador role",
    company: "pass Culture", role: "Ambassador",
    dates: "August 2024 – August 2025", location: "Lille, France",
    summary: "", responsibilities: [], skills: [],
  },
  {
    id: "publicis", logo: "publicis", chapter: "paris", kind: "Alternance · 2 years", current: true,
    company: "Publicis Conseil (Publicis Paris)", role: "International Assistant Account Executive",
    dates: "August 2026 – Present", location: "Paris, France",
    summary: "Supporting the Renault international account at Publicis Paris, coordinating international advertising campaigns across markets and working closely with cross-functional teams.",
    responsibilities: [
      "Support the coordination of international Renault campaigns across markets",
      "Help review advertising campaigns across countries",
      "Work closely with cross-functional teams",
    ],
    skills: ["Account management", "Campaign coordination", "Advertising", "Project management", "Communication"],
  },
];

/* --------------------------------------------------------------------------
   PROJECTS / CASE STUDIES.  Empty sections and empty facts are not displayed.
   -------------------------------------------------------------------------- */
var PROJECTS = [
  {
    id: "bernays", chapter: "lille", art: "bernays",
    // Featured image shown beside the introduction (editable in Edit Mode → Projects → BERNAYS → Featured image)
    featured: { src: "assets/photos/bernays-livret.webp", alt: "BERNAY’S magazine cover, with a quotation by Edward Bernays: the editorial booklet of the Bernays agency", caption: "BERNAYS — Editorial booklet designed by me.", description: "" },
    title: "BERNAYS", subtitle: "A full-service advertising agency simulation",
    context: "University project · Université de Lille", organization: "Come In Com' · Université de Lille",
    year: "", dates: "",
    role: "Project Coordinator · Head of the Sales Department",
    team: "Three departments: Creative, Event Planning, Project Sales",
    skills: ["Project coordination", "Strategy", "Communication", "Client-oriented thinking", "Account executive simulation"],
    gallery: [
      { src: "", caption: "Agency brochure" },
      { src: "", caption: "Imaginary advertising material" },
      { src: "", caption: "The immersive experience" },
    ],
    sections: [
      { title: "Brief", lead: true, body: ["Our class created a simulated full-service advertising agency named Bernays, after Edward Bernays, as an immersive way to experience the communication industry."] },
      { title: "Challenge", body: [] },
      { title: "Strategy", body: [
        "Bernays was built as a complete agency with three departments: Creative, Event Planning and Project Sales. I developed the core concept and, as project coordinator, held the whole together.",
        "As head of the Sales department I simulated the role of an advertising account executive, working on strategy, communication, client-oriented thinking and project coordination.",
      ] },
      { title: "Execution", body: ["We built an immersive experience, including brochures and imaginary advertising material, to bring the agency concept to life."] },
      { title: "Outcome", body: [] },
      { title: "What I learned", body: [] },
    ],
  },
  {
    /* Not in your LinkedIn profile, so hidden until you confirm your role. Untick "hidden" in Edit Mode to show it. */
    id: "comein", hidden: true, logo: "come-in-com", chapter: "lille",
    title: "COME IN COM'", subtitle: "Communication professions event · Université de Lille",
    context: "Event associated with the Université de Lille", organization: "Université de Lille",
    year: "", dates: "", role: "", team: "", skills: [], gallery: [],
    sections: [{ title: "Brief", lead: true, body: ["Come In Com' is a communication professions event associated with the Université de Lille."] }],
  },
  {
    /* Client work is confidential: hidden until you decide what can be shared publicly. */
    id: "renault-international", hidden: true, logo: "publicis", chapter: "paris",
    title: "Renault — International campaigns", subtitle: "Publicis Conseil",
    context: "Publicis Conseil · Renault international account", organization: "Publicis Conseil",
    year: "2026", dates: "August 2026 – Present", role: "International Assistant Account Executive", team: "", skills: ["Account management", "Campaign coordination", "Advertising"], gallery: [],
    sections: [{ title: "Brief", lead: true, body: ["Supporting the Renault international account at Publicis Paris, coordinating international advertising campaigns across markets."] }],
    confidential: true,
  },
];

/* --------------------------------------------------------------------------
   SKILLS · LANGUAGES · ACHIEVEMENTS · CERTIFICATIONS
   -------------------------------------------------------------------------- */
var SKILLS = [
  { group: "Agency & clients", items: ["Account management", "Campaign coordination", "Client-oriented thinking"] },
  { group: "Strategy & communication", items: ["Advertising", "Communication", "Strategic thinking"] },
  { group: "Delivery", items: ["Project management", "Project coordination", "International campaigns"] },
];
var LANGUAGES = [
  { name: "English", level: "Native or bilingual" },
  { name: "Turkish", level: "Native or bilingual" },
  { name: "French", level: "Native or bilingual" },
  { name: "American Sign Language (ASL)", level: "Elementary" },
];
var ACHIEVEMENTS = [];
var CERTIFICATIONS = [];

var ABOUT = {
  summary:
    "I am an International Assistant Account Executive at Publicis Conseil on the Renault international account, and a Master's student in Communication, Innovation, Médiations, Études (CIME) at Cnam.",
  personal: "",
  ambitions: "",
};

/* --------------------------------------------------------------------------
   LOGOS — one slot per organisation. Put the OFFICIAL file in assets/logos/ and set `file`.
   While `file` is "" a neutral monogram tile is shown (no logo is ever invented).
   wide: true = a horizontal wordmark (shown in a wider tile).
   -------------------------------------------------------------------------- */
var LOGOS = {
  "pierre-loti":    { name: "Lycée Français Pierre Loti", mono: "PL", file: "" },
  "besiktas-sanat": { name: "Beşiktaş Sanat Merkezi",     mono: "BS", file: "" },
  "tribal":         { name: "Tribal Worldwide",           mono: "TW", file: "" },
  "kafa":           { name: "KAFA TV",                    mono: "KT", file: "" },
  "arcelik":        { name: "Arçelik",                    mono: "AR", file: "" },
  "ng-iletisim":    { name: "NG İletişim",                mono: "NG", file: "" },
  "ptot-film":      { name: "PTOT Film",                  mono: "PT", file: "" },
  "univ-lille":     { name: "Université de Lille",        mono: "UL", file: "" },
  "pass-culture":   { name: "pass Culture",               mono: "pC", file: "" },
  "come-in-com":    { name: "Come In Com'",               mono: "CC", file: "" },
  "cnam":           { name: "Cnam",                       mono: "CN", file: "" },
  "publicis":       { name: "Publicis Conseil",           mono: "P",  file: "assets/logos/publicis-conseil.png", wide: true },
  "renault":        { name: "Renault",                    mono: "R",  file: "assets/logos/renault.webp" },
  /* The mark shown in the Paris transition and Paris hero. */
  "publicis-lion":  { name: "Publicis",                   mono: "",   file: "assets/logos/publicis-conseil.png", invert: false, wide: true },
};

/* --------------------------------------------------------------------------
   PHOTOS — real photographs only (nothing is generated). Put the file in assets/photos/ (or upload it in
   Edit Mode). Until it exists a quiet "image to add" slot shows. See IMAGES-NEEDED.md
   -------------------------------------------------------------------------- */
var PHOTOS = {
  "istanbul-hero":    { src: "assets/photos/galata-tower.jpg", alt: "Galata Tower, Istanbul", ratio: "21/9", pos: "50% 35%", caption: "Galata Tower", brief: "Photograph of the Galata Tower (yours or properly licensed) — assets/photos/galata-tower.jpg, landscape, ≥2400 px wide" },
  "istanbul-bridge":  { src: "assets/photos/bosphorus-bridge.jpg", alt: "The Bosphorus Bridge, Istanbul", ratio: "4/5", pos: "50% 50%", caption: "Bosphorus Bridge", brief: "Photograph of the Bosphorus Bridge — assets/photos/bosphorus-bridge.jpg, portrait" },
  "istanbul-school":  { src: "", alt: "", ratio: "4/5", brief: "Lycée Pierre Loti or a place from your school years (with permission) — portrait" },
  "lille-hero":       { src: "assets/photos/notre-dame-de-la-treille.jpg", alt: "Cathédrale Notre-Dame-de-la-Treille, Lille", ratio: "21/9", pos: "50% 40%", caption: "Cathédrale Notre-Dame-de-la-Treille", brief: "Photograph of the Cathédrale Notre-Dame-de-la-Treille — assets/photos/notre-dame-de-la-treille.jpg, landscape, ≥2400 px wide" },
  "lille-cathedral":  { src: "", alt: "", ratio: "4/5", brief: "Detail shot: Lille architecture or campus life — portrait" },
  "lille-campus":     { src: "", alt: "", ratio: "4/5", brief: "Université de Lille campus, or a Bernays event photo — portrait" },
  "paris-hero":       { src: "", alt: "", ratio: "21/9", brief: "Wide Paris view of your own (rooftops, Seine, your commute) — landscape, ≥2400 px wide" },
  "paris-cnam":       { src: "", alt: "", ratio: "4/5", brief: "Cnam building or a Paris study scene — portrait" },
  /* CV portrait (3:4). Replace, crop and reposition it in Edit Mode → Profile & contact → Profile photo. */
  "profile":          { src: "assets/photos/profile.jpg", alt: "Portrait of Selin Kaya", ratio: "3/4", pos: "50% 36%", zoom: 1, brief: "Edit portfolio → Profile & contact → Profile photo" },
  "paris-street":     { src: "", alt: "", ratio: "4/5", brief: "Paris street/café detail near Publicis — portrait" },
};

/* --------------------------------------------------------------------------
   PALETTES — colours of the inner pages. PALETTE_SET "A" = Istanbul blue · Lille grey · Paris brown.
   -------------------------------------------------------------------------- */
var PALETTE_SET = "A";
var PALETTES = {
  A: {
    istanbul: { bg: "#F7F7F4", tint: "#DCE6ED", ink: "#172B46", text: "#242B32", muted: "#566676", accent: "#426B8C", deep: "#172B46", soft: "#7895AA", line: "rgba(23,43,70,.16)", dark: "#172B46", ondark: "#E8EEF3" },
    lille:    { bg: "#F8F8F6", tint: "#ECEDEF", ink: "#292B2E", text: "#2F3236", muted: "#555B62", accent: "#555B62", deep: "#292B2E", soft: "#858B91", line: "#D9DADD",            dark: "#292B2E", ondark: "#ECEDEF" },
    paris:    { bg: "#F8F5F0", tint: "#E8DED3", ink: "#35251F", text: "#3D2E27", muted: "#765846", accent: "#765846", deep: "#50372D", soft: "#A18B7B", line: "rgba(53,37,31,.16)", dark: "#35251F", ondark: "#F1E9DF" },
    cv:       { bg: "#F8F8F6", tint: "#ECEDEF", ink: "#1F2124", text: "#2B2D30", muted: "#5E6369", accent: "#1F2124", deep: "#1F2124", soft: "#8A8F95", line: "#D9DADD",            dark: "#1F2124", ondark: "#ECEDEF" },
  },
  B: {
    istanbul: { bg: "#FAF8F7", tint: "#F0E4E6", ink: "#3A1621", text: "#2B2326", muted: "#6D5A60", accent: "#7A2236", deep: "#3A1621", soft: "#B78A94", line: "rgba(58,22,33,.16)", dark: "#3A1621", ondark: "#F3E7EA" },
    lille:    { bg: "#F6F8F9", tint: "#E3EAEF", ink: "#22303B", text: "#26323B", muted: "#566672", accent: "#46647F", deep: "#22303B", soft: "#8EA3B5", line: "rgba(34,48,59,.16)", dark: "#22303B", ondark: "#E7EEF3" },
    paris:    { bg: "#F9F7F2", tint: "#EEE7DA", ink: "#14110F", text: "#26211D", muted: "#6B6258", accent: "#8E7440", deep: "#14110F", soft: "#CDB68A", line: "rgba(20,17,15,.16)", dark: "#14110F", ondark: "#F2EBDD" },
    cv:       { bg: "#F8F8F6", tint: "#ECEDEF", ink: "#1F2124", text: "#2B2D30", muted: "#5E6369", accent: "#1F2124", deep: "#1F2124", soft: "#8A8F95", line: "#D9DADD",            dark: "#1F2124", ondark: "#ECEDEF" },
  },
};

/* CV page order: "recent" = most recent first, "chronological" = Istanbul → Lille → Paris. */
var CV_ORDER = "recent";

/* The parts Edit Mode can change (see js/editor.js). */
var EDITABLE = ["SITE", "ABOUT", "CHAPTERS", "EDUCATION", "EXPERIENCES", "PROJECTS", "SKILLS", "LANGUAGES", "ACHIEVEMENTS", "CERTIFICATIONS", "LOGOS", "PHOTOS"];
