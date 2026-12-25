import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { renderBriefHtml, type BriefData } from "../src/email/render.js";

const mockData: BriefData = {
  date: new Date(),
  inFlight: [
    {
      title: "Self-hosted Audible PWA",
      repo: "Audio-shelf",
      status: "favicon + maskable icons finalized; 95 tests green",
      url: "https://claude.ai/code/session_01UMBXkJ2YFQDmUenQJ8hMoU",
    },
  ],
  quicksumPicks: [
    {
      id: "1",
      title: "The Every",
      author: "Dave Eggers",
      hook: "A near-future satire about a tech monopoly that swallows privacy whole, one convenience at a time.",
    },
    {
      id: "2",
      title: "Atomic Habits",
      author: "James Clear",
      hook: "Small, consistent changes compound into identity-level transformation over time.",
    },
  ],
  // MENU_PREVIEW=unavailable renders the failure state instead.
  menu: process.env.MENU_PREVIEW === "unavailable" ? { status: "unavailable", categories: [], coveredCount: 0 } : {
    status: "ok",
    categories: [
      { category: "Dinners", items: ["Cajun shrimp pasta", "Sheet-pan chicken thighs + broccoli", "Beef and broccoli stir fry"] },
      { category: "Pre-Workout Meal", items: ["Overnight oats with peanut butter"] },
      { category: "Lunches", items: ["Leftover rotation", "Turkey wraps"] },
    ],
    coveredCount: 3,
  },
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const outPath = path.join(__dirname, "..", "preview.html");
writeFileSync(outPath, renderBriefHtml(mockData), "utf-8");
console.log(`Preview written to ${outPath}`);
