// Onboarding: what each kind of person starts with. Titles must exist in RULES.
const PROFILES = [
  { id: "student", groups: ["School", "Mail & Calendar", "Docs", "Reading", "AI", "Social", "Entertainment", "Finance"] },
  { id: "work", groups: ["Mail & Calendar", "Team chat", "Projects", "Docs", "AI", "Finance"] },
  { id: "everyday", groups: EVERYDAY },
  { id: "developer", groups: ["GitHub", "Code help", "Local", "Cloud", "Projects", "Mail & Calendar", "AI", "Finance"] },
  { id: "designer", groups: ["Design", "Projects", "Team chat", "Docs", "Mail & Calendar", "Finance"] },
  { id: "researcher", groups: ["Reading", "Docs", "GitHub", "Mail & Calendar", "News", "Finance"] },
  { id: "teacher", groups: ["School", "Docs", "Mail & Calendar", "Team chat", "Reading", "Finance"] },
  { id: "investor", groups: ["Markets", "Finance", "News", "Social", "Mail & Calendar", "AI"] },
  { id: "creator", groups: ["Creator tools", "Design", "Social", "Docs", "Mail & Calendar", "Finance"] },
  { id: "business", groups: ["Selling", "Finance", "Mail & Calendar", "Docs", "Creator tools", "Shopping"] },
  { id: "jobs", groups: ["Jobs", "Mail & Calendar", "Docs", "Social", "AI", "Finance"] },
  { id: "gamer", groups: ["Games", "Social", "Entertainment", "Shopping", "Mail & Calendar", "Finance"] },
];

// What people see beside each group. Groups not listed here are never offered to others.
const ABOUT = Object.fromEntries([
  "School", "Mail & Calendar", "Team chat", "Projects", "Docs", "AI", "Reading", "GitHub", "Code help", "Local", "Design",
  "News", "Social", "Shopping", "Entertainment", "Travel", "Finance", "Markets", "Selling", "Creator tools", "Games", "Jobs",
  "Grad apps", "Cloud",
].map((id) => [id, say(`about_${slug(id)}`)]));
