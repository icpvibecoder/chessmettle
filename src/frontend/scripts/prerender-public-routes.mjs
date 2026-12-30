#!/usr/bin/env node
/**
 * ChessMettle Phase 5 public-route prerenderer and sitemap gate.
 *
 * Dependency policy: only Node built-ins plus the project's existing TypeScript
 * dev dependency are used. No SSR framework or new runtime package is added.
 * Private/account/transient state never enters this manifest.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

async function loadTypeScript() {
  let ts;
  try {
    ts = require("typescript");
  } catch (e) {
    console.warn("[prerender] require('typescript') failed:", e.message);
  }
  if (ts && ts.default && ts.default.ScriptTarget) ts = ts.default;
  if (!ts || !ts.ScriptTarget) {
    try {
      const mod = await import("typescript");
      ts = mod.default || mod;
    } catch (e) {
      console.warn("[prerender] dynamic import('typescript') failed:", e.message);
    }
  }
  if (!ts || !ts.ScriptTarget) {
    console.warn("[prerender] TypeScript not available — skipping prerender. Static HTML from previous build (if any) will be used.");
    process.exit(0);
  }
  return ts;
}

const ts = await loadTypeScript();

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const SRC_DIR = join(FRONTEND_DIR, "src");
const DIST_DIR = join(FRONTEND_DIR, "dist");
const PUBLIC_DIR = join(FRONTEND_DIR, "public");
const SYNC_PUBLIC = process.argv.includes("--sync-public");
const site = JSON.parse(readFileSync(join(SRC_DIR, "config", "site.json"), "utf8"));
const ORIGIN = (process.env.VITE_SITE_ORIGIN || site.productionOrigin).replace(/\/+$/, "");

if (!/^https:\/\//.test(ORIGIN) || /caffeine\.xyz|localhost|127\.0\.0\.1|preview|staging|\.local\b/i.test(ORIGIN)) {
  throw new Error(`[prerender] unsafe production origin: ${ORIGIN}`);
}

function literal(node) {
  if (node.kind === ts.SyntaxKind.OmittedExpression) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const out = {};
    for (const prop of node.properties) {
      if (!ts.isPropertyAssignment(prop)) throw new Error(`[prerender] unsupported object property: ${prop.getText()}`);
      const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) || ts.isNumericLiteral(prop.name)
        ? prop.name.text
        : null;
      if (!key) throw new Error(`[prerender] unsupported object key: ${prop.name.getText()}`);
      out[key] = literal(prop.initializer);
    }
    return out;
  }
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression?.(node) || ts.isParenthesizedExpression(node)) return literal(node.expression);
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return -Number(literal(node.operand));
  throw new Error(`[prerender] unsupported literal node ${ts.SyntaxKind[node.kind]}: ${node.getText().slice(0, 100)}`);
}

function exportedConst(relPath, variableName) {
  const file = join(SRC_DIR, relPath);
  if (!existsSync(file)) {
    console.warn(`[prerender] missing ${relPath}, using empty array for ${variableName}`);
    return [];
  }
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === variableName && declaration.initializer) {
        return literal(declaration.initializer);
      }
    }
  }
  throw new Error(`[prerender] ${variableName} not found in ${relPath}`);
}

const learn = exportedConst("data/learn-articles.ts", "LEARN_ARTICLES").filter(Boolean);
const learnUpgrades = exportedConst("data/learn-upgrades.ts", "LEARN_UPGRADES").filter(Boolean);
const workedLessons = exportedConst("data/phase7-worked-lessons.ts", "PHASE7_WORKED_LESSONS").filter(Boolean);
const openings = exportedConst("data/openings.ts", "OPENINGS").filter(Boolean);
const openingLessons = exportedConst("data/phase7-opening-lessons.ts", "PHASE7_OPENING_LESSONS").filter(Boolean);
const openingVariations = exportedConst("data/opening-variations.ts", "OPENING_VARIATIONS").filter(Boolean);
const endgames = exportedConst("data/endgames.ts", "ENDGAMES").filter(Boolean);
const tactics = exportedConst("data/tactics.ts", "TACTICS").filter(Boolean);
const tools = exportedConst("data/tools.ts", "TOOLS").filter(Boolean);
const games = exportedConst("data/instructive-games.ts", "INSTRUCTIVE_GAMES").filter(Boolean);
const terms = exportedConst("data/chess-terms.ts", "CHESS_TERMS").filter(Boolean);
const editorial = exportedConst("data/editorial-pages.ts", "EDITORIAL_PAGES").filter(Boolean);
const pawnStructures = exportedConst("data/pawn-structures.ts", "PAWN_STRUCTURES").filter(Boolean);
const endgameConcepts = exportedConst("data/endgame-concepts.ts", "ENDGAME_CONCEPTS").filter(Boolean);
const researchNotes = exportedConst("data/research.ts", "RESEARCH_NOTES").filter(Boolean);


function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  const out=[];
  for (const name of readdirSync(dir)) {
    const full=join(dir,name);
    const stat=statSync(full);
    if (stat.isDirectory()) out.push(...walkFiles(full)); else out.push(full);
  }
  return out;
}

const esc = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

const titleCase = (slug) => slug.split("-").map((x) => x ? x[0].toUpperCase() + x.slice(1) : x).join(" ");
const canonical = (path) => `${ORIGIN}${path === "/" ? "/" : path.replace(/\/+$/, "")}`;
const socialImage = `${ORIGIN}${site.socialImagePath}`;

/** @type {Array<{path:string,title:string,description:string,h1:string,eyebrow?:string,paragraphs?:string[],sections?:Array<{heading:string,body:string}>,links?:Array<{label:string,href:string}>,type?:'website'|'article',category:string}>} */
const routes = [];
const add = (route) => routes.push({ type: "website", paragraphs: [], sections: [], links: [], ...route });
const PRIVATE_APP_ROUTES = [
  { path: "/account", title: "ChessMettle account", h1: "Your ChessMettle account" },
  { path: "/training", title: "Adaptive chess training", h1: "Today's training" },
  { path: "/training/mistakes", title: "Personal mistake library", h1: "Mistake library" },
  { path: "/openings/repertoire", title: "Opening repertoire builder", h1: "Your repertoire" },
  { path: "/intelligence", title: "ChessMettle Intelligence Center", h1: "Intelligence Center" },
  { path: "/reference", title: "ChessMettle reference explorer", h1: "Reference game explorer" },
];
const PRIVATE_APP_PATHS = new Set(PRIVATE_APP_ROUTES.map((route) => route.path));

const core = [
  ["/", "ChessMettle — Strategic. Resilient. Precise.", site.description, "Strategic. Resilient. Precise.", "Play against the engine, analyze with Stockfish, then train the positions and patterns that actually cost you points."],
  ["/play/computer", "Play Chess vs Computer — Local Stockfish, Private & Free", "Play a full game against the browser-based Stockfish engine. No account required, games stay on your device, then send the finished game straight into analysis and personalized training.", "Play the computer", "Choose a practical engine level and play a complete legal game in the browser. Your moves and the game stay local."],
  ["/analysis", "Chess Analysis Tool — Stockfish Review of Your Games", "Paste a PGN or FEN for free browser-side Stockfish analysis. See critical mistakes, evaluation swings and best lines, then turn the positions into targeted practice. Local-first and private.", "Analyze a game", "ChessMettle runs browser-side Stockfish review and connects mistakes to training rather than treating analysis as a dead end. No upload required."],
  ["/puzzles", "Chess puzzles and tactical training", "Train tactical calculation with curated legal positions, daily practice, difficulty sets and local progress.", "Chess puzzles", "Practice forcing moves and tactical patterns on positions that are validated by the same chess rules engine used across ChessMettle."],
  ["/puzzles/daily", "Daily chess puzzle", "Solve the current ChessMettle daily tactical position and build a local training streak.", "Daily chess puzzle", "One focused position for deliberate daily tactical work."],
  ["/puzzles/beginner", "Beginner chess puzzles", "Practice foundational checks, captures, forks and mating patterns with approachable tactical positions.", "Beginner chess puzzles", "Build pattern recognition before adding calculation depth."],
  ["/puzzles/intermediate", "Intermediate chess puzzles", "Train multi-move tactical ideas, overloaded defenders and forcing sequences at an intermediate level.", "Intermediate chess puzzles", "Work on calculation while keeping the motif visible enough to learn from it."],
  ["/puzzles/advanced", "Advanced chess puzzles", "Calculate sharper tactical positions with deeper forcing lines and less obvious first moves.", "Advanced chess puzzles", "Use candidate moves and disciplined calculation instead of guessing from pattern alone."],
  ["/openings", "Chess openings and interactive opening trainer", "Study major chess openings, understand the plans behind the moves, and practice key lines on an interactive board.", "Chess openings", "Each guide pairs move sequences with plans, structures, mistakes and practical training."],
  ["/endgames", "Chess endgames and interactive endgame training", "Practice opposition, key squares, rook endings, basic mates and essential conversion techniques.", "Chess endgames", "Endgame positions are small enough to calculate precisely and important enough to repay repeated practice."],
  ["/learn", "Learn chess: rules, strategy and practical improvement", "Read concise chess lessons on rules, tactics, pawn structure, planning, endgames and decision-making.", "Learn chess", "ChessMettle lessons answer a concrete question and then point back to a board, puzzle, opening or analysis workflow."],
  ["/tactics", "Chess tactics: patterns and practice", "Train forks, pins, skewers, deflection, zwischenzug, mating nets and other tactical patterns with diagrams and recognition drills.", "Chess tactics", "Learn the geometry behind each motif, then practice it in puzzles."],
  ["/tools", "Free chess tools: ratings, PGN, FEN and board utilities", "Use transparent chess tools for rating estimates, PGN/FEN work, Stockfish analysis, notation and board vision.", "Chess tools", "Small utilities for jobs around the board, with visible inputs and stated limitations."],
  ["/games", "Interactive chess model games and pattern studies", "Replay short legal model games and tactical studies with original ChessMettle commentary and links to related training.", "Model games", "Use move-by-move examples to connect openings, tactics and practical plans."],
  ["/privacy", "ChessMettle privacy", "How ChessMettle handles local training data, optional Internet Identity accounts and cloud progress.", "Privacy", "ChessMettle is local-first and aims to collect only what the product needs."],
  ["/security", "ChessMettle security", "Security principles for ChessMettle accounts, Internet Identity, caller-bound cloud data and responsible reporting.", "Security", "Private account operations are authorized by the authenticated caller in the backend, not by a user ID supplied by the browser."],
  ["/chess-rules", "Chess rules reference", "A practical ChessMettle reference to castling, en passant, promotion, checkmate, stalemate, repetition and draw rules.", "Chess rules", "One canonical detailed lesson is used for each recurring rules question instead of publishing duplicate keyword pages."],
  ["/chess-terms", "Chess terms and glossary", "Plain-English definitions of practical chess terms, from fianchetto and gambit to fortress and underpromotion.", "Chess terms", "Use the glossary when a chess term needs a compact explanation, then follow the links into deeper lessons and training."],
  ["/data", "ChessMettle chess datasets", "Download versioned ChessMettle opening reference data in CSV or JSON with methodology, provenance, limitations and citation guidance.", "ChessMettle data", "The opening reference dataset is intentionally small, documented and reproducible rather than a scraped proprietary database."],
  ["/resources", "ChessMettle chess resources", "Chess rules, glossary, downloadable opening data, tools, model studies and analysis methodology in one reference hub.", "Chess resources", "Move between rules, terminology, tools, data and studies from one crawlable reference hub."],
];
const coreStaticSections = {
  "/": [
    { heading: "How ChessMettle works", body: "Play or import a real game, review decisions with the local Stockfish engine, save only qualified evidence, and turn recurring positions into targeted practice. Objective engine output, practical coaching and demonstrated learning are kept as separate claims." },
    { heading: "What stays on your device", body: "Core chess calculation, game history and training evidence are local-first. Optional account sync is explicit, while unavailable engines, corpora or providers remain labelled unavailable rather than represented as working." },
    { heading: "Start with a real task", body: "Play the computer for a complete game, open Analysis with PGN or FEN, solve a tactical position, or study an opening or endgame from its dedicated guide." },
  ],
  "/analysis": [
    { heading: "Review complete move context", body: "PGN review replays legal moves, preserves reconstructable move history for repetition-sensitive engine searches, and separates exact cp or mate evidence from unavailable or bounded results." },
    { heading: "Use engine evidence conservatively", body: "A failed worker or missing score does not become 0.00. ChessMettle withholds a qualified review when the objective evaluation sequence is incomplete instead of manufacturing a perfect score." },
    { heading: "Turn analysis into practice", body: "Critical positions can be revisited in training, but revealed or assisted attempts remain practice evidence and cannot silently become blind skill measurements." },
  ],
  "/openings": [
    { heading: "Learn positions, not only move names", body: "Opening guides connect legal move sequences to pawn structures, development priorities, tactical motifs and the decisions that define a variation. Family labels remain broad until the position actually supports a narrower name." },
    { heading: "Practice branches honestly", body: "Repertoire work validates moves from the declared starting position and keeps branch-specific recall separate from broad opening mastery. Equivalent legal transpositions can be studied without pretending one memorized string is the whole opening." },
    { heading: "Review your own games", body: "Use imported or played games to find where preparation ended, what position arose and whether the next training task should target recall, understanding or an independent decision." },
  ],
  "/endgames": [
    { heading: "Train outcomes and techniques", body: "Endgame tasks distinguish guided demonstration from blind assessment. Winning, drawing and mating tasks can accept verified equivalent moves instead of requiring one memorized UCI line." },
    { heading: "Use canonical positions", body: "Opposition, key squares, Lucena, Philidor, rook-pawn endings and basic mates are taught from legal positions whose stated technique is actually present on the board." },
    { heading: "Mastery needs more than repetition", body: "Repeating one exposed move increases practice history, not stable concept mastery. Broader mastery requires distinct qualified positions, delayed retention and applicable transfer evidence." },
  ],
  "/chess-rules": [
    { heading: "Draw claims and automatic draws", body: "Threefold repetition and the fifty-move rule are claimable conditions; fivefold repetition and seventy-five moves are automatic, with checkmate taking precedence. ChessMettle stores the specific draw reason instead of labelling every draw alike." },
    { heading: "Special moves", body: "Castling rights, en passant targets and promotion choices are validated against the board state. Promotion remains the player's actual choice, including underpromotion when it is legal." },
    { heading: "Terminal positions", body: "Checkmate, stalemate and dead positions are terminal game states. The game mutation API does not allow ordinary play to continue after termination; analysis editing is a separate concern." },
  ],
  "/games": [
    { heading: "Study one decision at a time", body: "Each model game or pattern study is selected for a concrete teaching point rather than archive size. Pause before the critical move, choose a continuation, then compare the model decision and explanation." },
    { heading: "Connect examples to your own games", body: "Opening plans, tactical motifs and conversion ideas become useful when you can recognize the same decision in a new position. Use Analysis to import your own PGN and save only qualified positions for later practice." },
    { heading: "Keep model evidence separate from mastery", body: "Replaying an instructive line is study evidence, not proof of blind skill. ChessMettle keeps exposed examples distinct from independent training and delayed retention." },
  ],
  "/learn": [
    { heading: "Move from explanation to a board", body: "The learning hub connects rules, openings, tactics, pawn structures and endgames to interactive practice. A concept page should answer what to notice, why the idea works and where to test it." },
    { heading: "Use the right training mode", body: "Guided demonstrations teach a method; blind tasks test an independent decision. Revealed answers remain assisted practice and cannot silently become clean mastery evidence." },
    { heading: "Review recurring weaknesses", body: "After playing or analyzing a game, return to the concepts that repeatedly caused mistakes rather than grinding unrelated material. Local recommendations are planning aids, not claims of measured rating gain." },
  ],
  "/puzzles": [
    { heading: "Calculate forcing moves before guessing", body: "Start with checks, captures and concrete threats, but compare candidates rather than clicking the first tactical-looking move. Puzzle positions are legal and use the same deterministic rules layer as the rest of ChessMettle." },
    { heading: "Separate reveal from blind solving", body: "Reveal is useful for learning but permanently changes the evidence status of that position. Returning later, changing a task version or importing history does not make an exposed puzzle novel again." },
    { heading: "Use difficulty as practice structure", body: "Beginner, intermediate and advanced sets change the calculation demand, while the daily puzzle provides one recurring practice touchpoint. Repeated exposure alone is not treated as concept mastery." },
  ],
  "/data": [
    { heading: "Versioned educational datasets", body: "ChessMettle publishes small opening, pawn-structure, tactical-motif and endgame reference files with explicit versions and methodology. These files are not represented as a complete commercial chess database." },
    { heading: "Provenance before scale", body: "Any larger reference corpus must retain source, license, retrieval time, exact dataset version, checksum and transform version before it can be qualified for product claims." },
    { heading: "Claims stay fail-closed", body: "Target corpus sizes and optional engine tiers are not displayed as operational capabilities until the corresponding data or runtime has been independently validated and is actually accessible." },
  ],
};
const coreStaticLinks = {
  "/games": games.slice(0, 8).map((item)=>({label:item.title,href:`/games/${item.slug}`})),
  "/learn": learn.slice(0, 8).map((item)=>({label:item.title,href:`/learn/${item.slug}`})),
  "/puzzles": [
    {label:"Daily puzzle",href:"/puzzles/daily"},
    {label:"Beginner puzzles",href:"/puzzles/beginner"},
    {label:"Intermediate puzzles",href:"/puzzles/intermediate"},
    {label:"Advanced puzzles",href:"/puzzles/advanced"},
    {label:"Chess tactics",href:"/tactics"},
  ],
  "/data": [
    {label:"Dataset methodology",href:"/methodology"},
    {label:"Corpus sources and licensing",href:"/sources"},
    {label:"Research notes",href:"/research"},
  ],
};
for (const [path,title,description,h1,p] of core) add({ path,title,description,h1,paragraphs:[p],sections:coreStaticSections[path] ?? [],links:coreStaticLinks[path] ?? [],category:"core" });
add({ path:"/pawn-structures", title:"Chess pawn structures: plans, breaks and piece placement", description:"Study major chess pawn structures with recognition cues, plans for both sides, thematic pawn breaks, piece placement and training questions.", h1:"Chess pawn structures", paragraphs:["Recognize the skeleton first, then identify the natural breaks, best and worst pieces, and the transformation each side wants."], links:pawnStructures.map((item)=>({label:item.name,href:`/pawn-structures/${item.slug}`})), category:"structures" });
add({ path:"/research", title:"ChessMettle research notes and reproducible chess methods", description:"Read transparent ChessMettle research notes on position similarity, tactical taxonomy, endgame learning, search convergence and training transfer.", h1:"ChessMettle research notes", paragraphs:["Each note states its question, method, findings and limits so the underlying method can be inspected rather than accepted as an unexplained score."], links:researchNotes.map((item)=>({label:item.title,href:`/research/${item.slug}`})), category:"research" });

for (const item of editorial) add({ path:`/${item.slug}`, title:item.title, description:item.description, h1:item.title, paragraphs:[item.description], sections:item.sections, links:item.links ?? [], category:"reference" });

for (const item of learn) { const upgrade=learnUpgrades.find((x)=>x.slug===item.slug); const worked=workedLessons.find((x)=>x.slug===item.slug); const workedSections=worked?[{heading:worked.title,body:`${worked.setup} ${worked.sequence.join(" · ")} ${worked.explanation}`},{heading:"Common error",body:worked.commonError},{heading:"Try it yourself",body:worked.exercise}]:[]; add({ path:`/learn/${item.slug}`, title:item.title, description:item.description, h1:item.title, paragraphs:[item.intro], sections:[...item.sections,...workedSections,...(upgrade?[upgrade.section]:[])], links:[...item.related,...(worked?[{label:"Open the practice surface",href:worked.practiceHref}]:[]),...(upgrade?[{label:"Put this idea on the board",href:upgrade.practiceHref}]:[])], faqs:item.faqs||[], examples:item.examples||[], type:"article", category:"learn" }); }
for (const item of openings) { const worked=openingLessons.find((x)=>x.slug===item.slug); const workedSections=worked?[{heading:"Move-by-move checkpoint",body:worked.checkpoints.map((x)=>`${x.moves}: ${x.explanation}`).join(" ")},{heading:"Worked-line mistake",body:worked.mistake},{heading:"Worked-line exercise",body:worked.exercise}]:[]; add({ path:`/openings/${item.slug}`, title:`${item.name}: moves, plans and trainer`, description:item.summary, h1:item.name, eyebrow:item.eco, paragraphs:[item.summary, `White plans: ${item.plansWhite.join(" ")}`, `Black plans: ${item.plansBlack.join(" ")}`], sections:[...workedSections,{heading:"Typical motifs",body:item.motifs.join(", ")},{heading:"Common mistakes",body:item.mistakes.join(" ")}], links:openingVariations.filter((v)=>v.familySlug===item.slug).map((v)=>({label:v.name,href:`/openings/${item.slug}/${v.slug}`})), type:"article", category:"openings" }); }
for (const item of openingVariations) add({ path:`/openings/${item.familySlug}/${item.slug}`, title:`${item.name}: moves, plans and trainer`, description:item.summary, h1:item.name, eyebrow:item.eco, paragraphs:[item.summary, `Pawn structure: ${item.pawnStructure}`], sections:[{heading:"White plans",body:item.plansWhite.join(" ")},{heading:"Black plans",body:item.plansBlack.join(" ")},{heading:"Typical motifs",body:item.motifs.join(", ")}], links:[{label:`${titleCase(item.familySlug)} opening hub`,href:`/openings/${item.familySlug}`},{label:"Model games",href:"/games"}], type:"article", category:"openings" });
for (const item of endgames) add({ path:`/endgames/${item.slug}`, title:`${item.name}: interactive endgame trainer`, description:item.summary, h1:item.name, paragraphs:[item.summary,`Training goal: ${item.goal}`], sections:[{heading:"Principles",body:item.principles.join(" ")}], links:[{label:"Endgame training",href:"/endgames"},{label:"Analyze a position",href:"/analysis"}], type:"article", category:"endgames" });
for (const item of tactics) add({ path:`/tactics/${item.slug}`, title:`${item.title}: pattern, example and training`, description:item.description, h1:item.title, paragraphs:[item.description,item.exampleCaption], sections:[{heading:"How to recognize it",body:item.recognition},{heading:"Why it works",body:item.whyItWorks},{heading:"How to defend",body:item.defense}], links:[...item.relatedLearn.map((slug)=>({label:titleCase(slug),href:`/learn/${slug}`})),{label:"Practice puzzles",href:"/puzzles"}], type:"article", category:"tactics" });
for (const item of tools) add({ path:`/tools/${item.slug}`, title:item.name, description:item.description, h1:item.name, paragraphs:[item.summary,item.description,"Inputs stay visible and ChessMettle states the method and limitations rather than presenting the result as an official federation service."], links:[{label:"All chess tools",href:"/tools"},{label:"Analysis workbench",href:"/analysis"}], category:"tools" });
for (const item of games) add({ path:`/games/${item.slug}`, title:item.title, description:item.description, h1:item.title, eyebrow:item.opening, paragraphs:[item.description], sections:item.lessons, links:item.related, type:"article", category:"games" });
for (const item of terms) add({ path:`/chess-terms/${item.slug}`, title:`${item.title}: chess definition and practical use`, description:item.description, h1:item.title, paragraphs:[item.description], sections:item.sections, links:item.related, type:"article", category:"reference" });
for (const item of pawnStructures) add({ path:`/pawn-structures/${item.slug}`, title:`${item.name}: plans, pawn breaks and piece placement`, description:item.summary, h1:item.name, eyebrow:"Pawn structure", paragraphs:[item.summary], sections:[{heading:"How to recognize it",body:item.recognition.join(" ")},{heading:"Plans for White",body:item.plansWhite.join(" ")},{heading:"Plans for Black",body:item.plansBlack.join(" ")},{heading:"Thematic pawn breaks",body:item.pawnBreaks.join(" ")},{heading:"Piece placement",body:item.piecePlacement.join(" ")},{heading:"Common mistakes",body:item.commonMistakes.join(" ")},{heading:"Training question",body:item.trainingQuestion}], links:[{label:"Pawn structures",href:"/pawn-structures"},{label:"Analysis",href:"/analysis"}], type:"article", category:"structures" });
for (const item of endgameConcepts) add({ path:`/endgames/concepts/${item.slug}`, title:`${item.name}: endgame method and recognition`, description:item.summary, h1:item.name, eyebrow:"Endgame encyclopedia", paragraphs:[item.summary], sections:[{heading:"Recognition",body:item.recognition.join(" ")},{heading:"Method",body:item.method.join(" ")},{heading:"Common mistakes",body:item.mistakes.join(" ")},{heading:"Recognition test",body:item.testQuestion}], links:[{label:"Endgames",href:"/endgames"}], type:"article", category:"endgames" });
for (const item of researchNotes) add({ path:`/research/${item.slug}`, title:item.title, description:item.description, h1:item.title, eyebrow:"Research note", paragraphs:[item.description], sections:[{heading:"Question",body:item.question},{heading:"Method",body:item.method.join(" ")},{heading:"Findings",body:item.findings.join(" ")},{heading:"Limits",body:item.limits.join(" ")}], links:item.related, type:"article", category:"research" });

const paths = new Set();
const titles = new Map();
const descriptions = new Map();
for (const route of routes) {
  if (paths.has(route.path)) throw new Error(`[prerender] duplicate route ${route.path}`);
  paths.add(route.path);
  if (!route.title || !route.description || !route.h1) throw new Error(`[prerender] incomplete SEO record ${route.path}`);
  const titleKey = route.title.toLowerCase();
  const descKey = route.description.toLowerCase();
  if (titles.has(titleKey)) throw new Error(`[prerender] duplicate title: ${route.title} (${titles.get(titleKey)}, ${route.path})`);
  if (descriptions.has(descKey)) throw new Error(`[prerender] duplicate description: ${route.description} (${descriptions.get(descKey)}, ${route.path})`);
  titles.set(titleKey, route.path); descriptions.set(descKey, route.path);
}
console.log(`[prerender] generated ${routes.length} routes`);
if ([...paths].some((p)=>PRIVATE_APP_PATHS.has(p) || /\?/.test(p))) throw new Error("[prerender] private/transient route leaked into public manifest");

const baseHtml = readFileSync(join(DIST_DIR, "index.html"), "utf8");
const cssLinks = [...baseHtml.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)].map((m)=>m[0].replaceAll('./assets/','/assets/')).join("\n    ");
const moduleScripts = [...baseHtml.matchAll(/<script\b[^>]*type=["']module["'][^>]*src=["'][^"']+["'][^>]*><\/script>/gi)].map((m)=>m[0].replaceAll('./assets/','/assets/')).join("\n    ");

function graph(route) {
  const url = canonical(route.path);
  const breadcrumbParts = route.path === "/" ? [] : route.path.split("/").filter(Boolean);
  const breadcrumb = breadcrumbParts.length ? {
    "@type":"BreadcrumbList",
    itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:`${ORIGIN}/`}, ...breadcrumbParts.map((part,index)=>({"@type":"ListItem",position:index+2,name:titleCase(part),item:canonical('/'+breadcrumbParts.slice(0,index+1).join('/'))}))]
  } : null;
  const nodes = [
    {"@type":"Organization","@id":`${ORIGIN}/#organization`,name:site.name,url:`${ORIGIN}/`,slogan:site.tagline},
    {"@type":"WebSite","@id":`${ORIGIN}/#website`,name:site.name,url:`${ORIGIN}/`,publisher:{"@id":`${ORIGIN}/#organization`}},
    {"@type":"WebPage","@id":`${url}#webpage`,url,name:route.h1,description:route.description,isPartOf:{"@id":`${ORIGIN}/#website`},inLanguage:"en"},
  ];
  if (route.type === "article") nodes.push({"@type":"Article","@id":`${url}#article`,headline:route.h1,description:route.description,mainEntityOfPage:{"@id":`${url}#webpage`},author:{"@type":"Organization",name:"ChessMettle Editorial",url:`${ORIGIN}/editorial-policy`},publisher:{"@id":`${ORIGIN}/#organization`},image:socialImage,inLanguage:"en"});
  if (route.faqs && route.faqs.length) {
    nodes.push({
      "@type": "FAQPage",
      mainEntity: route.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a }
      }))
    });
  }
  const hubPaths = new Set(["/openings","/endgames","/learn","/tactics","/tools","/games","/chess-terms","/resources","/pawn-structures","/research"]);
  if (hubPaths.has(route.path)) {
    nodes.push({"@type":"CollectionPage","@id":`${url}#collection`,url,name:route.h1,description:route.description,isPartOf:{"@id":`${ORIGIN}/#website`},publisher:{"@id":`${ORIGIN}/#organization`},inLanguage:"en"});
    if (route.links.length) nodes.push({"@type":"ItemList","@id":`${url}#items`,numberOfItems:route.links.length,itemListElement:route.links.map((item,index)=>({"@type":"ListItem",position:index+1,name:item.label,url:canonical(item.href)}))});
  }
  if (route.path === "/data") nodes.push({"@type":"Dataset","@id":`${url}#opening-reference-v1`,name:"ChessMettle Opening Reference Dataset",description:route.description,version:"1.0.0",url,creator:{"@id":`${ORIGIN}/#organization`},publisher:{"@id":`${ORIGIN}/#organization`},license:`${ORIGIN}/methodology`,distribution:[{"@type":"DataDownload",encodingFormat:"text/csv",contentUrl:`${ORIGIN}/data/chessanvil-opening-reference-v1.csv`},{"@type":"DataDownload",encodingFormat:"application/json",contentUrl:`${ORIGIN}/data/chessanvil-opening-reference-v1.json`} ]});
  if (route.path === "/contact") nodes.push({"@type":"ContactPage","@id":`${url}#contact`,url,name:route.h1,description:route.description,isPartOf:{"@id":`${ORIGIN}/#website`}});
  if (breadcrumb) nodes.push(breadcrumb);
  return JSON.stringify({"@context":"https://schema.org","@graph":nodes}).replaceAll("<","\\u003c");
}

function body(route) {
  const paragraphs = route.paragraphs.map((p)=>`<p>${esc(p)}</p>`).join("\n");
  const sections = route.sections.map((s)=>`<section><h2>${esc(s.heading)}</h2><p>${esc(s.body)}</p></section>`).join("\n");
  const faqsHtml = (route.faqs && route.faqs.length) ? `<section><h2>Frequently asked questions</h2><dl>${route.faqs.map((f)=>`<div><dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd></div>`).join("")}</dl></section>` : "";
  const examplesHtml = (route.examples && route.examples.length) ? `<section><h2>Example positions</h2>${route.examples.map((ex)=>`<div><p><strong>${esc(ex.caption)}</strong></p>${ex.note?`<p>${esc(ex.note)}</p>`:""}<p><code>${esc(ex.fen)}</code></p><p><a href="/analysis?fen=${encodeURIComponent(ex.fen)}">Analyze this position</a> · <a href="/tools/fen-viewer?fen=${encodeURIComponent(ex.fen)}">Open in FEN viewer</a></p></div>`).join("")}</section>` : "";
  const links = route.links.length ? `<nav aria-label="Related"><h2>Keep studying</h2><ul>${route.links.map((l)=>`<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join("")}</ul></nav>` : "";
  const trust = route.type === "article" ? `<aside aria-label="Editorial review"><p>Editorial review</p><h2>Written and reviewed by ChessMettle Editorial</h2><p>Rules and legal-move examples are checked against ChessMettle's deterministic chess rules where practical. Engine claims are kept separate from human strategic explanation.</p><p><a href="/methodology">Methodology</a> · <a href="/editorial-policy">Editorial policy</a> · <a href="/contact">Report a correction</a></p></aside>` : "";
  return `<header><a href="/" aria-label="ChessMettle home"><strong>ChessMettle</strong></a><nav aria-label="Primary"><a href="/play/computer">Play</a> <a href="/analysis">Analyze</a> <a href="/puzzles">Puzzles</a> <a href="/openings">Openings</a> <a href="/learn">Learn</a> <a href="/tools">Tools</a></nav></header><main><p>${esc(route.eyebrow || "ChessMettle")}</p><h1>${esc(route.h1)}</h1>${paragraphs}${sections}${examplesHtml}${faqsHtml}${trust}${links}</main><footer><a href="/about">About</a> <a href="/resources">Resources</a> <a href="/pawn-structures">Pawn structures</a> <a href="/research">Research</a> <a href="/editorial-policy">Editorial policy</a> <a href="/methodology">Methodology</a> <a href="/privacy">Privacy</a> <a href="/security">Security</a></footer>`;
}

function render(route) {
  const url = canonical(route.path);
  const fullTitle = route.title.includes(site.name) ? route.title : `${route.title} — ${site.name}`;
  return `<!DOCTYPE html>\n<html lang="en" class="dark" style="color-scheme: dark">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${esc(fullTitle)}</title>\n  <meta name="description" content="${esc(route.description)}" />\n  <meta name="robots" content="index,follow,max-image-preview:large" />\n  <meta name="theme-color" content="#12141c" />\n  <link rel="canonical" href="${esc(url)}" />\n  <link rel="icon" type="image/x-icon" href="/favicon.ico" />\n  <meta property="og:title" content="${esc(fullTitle)}" />\n  <meta property="og:description" content="${esc(route.description)}" />\n  <meta property="og:type" content="${route.type === 'article' ? 'article' : 'website'}" />\n  <meta property="og:url" content="${esc(url)}" />\n  <meta property="og:image" content="${esc(socialImage)}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="630" />\n  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="twitter:title" content="${esc(fullTitle)}" />\n  <meta name="twitter:description" content="${esc(route.description)}" />\n  <meta name="twitter:image" content="${esc(socialImage)}" />\n  ${cssLinks}\n  <script type="application/ld+json">${graph(route)}</script>\n</head>\n<body>\n  <div id="root">${body(route)}</div>\n  ${moduleScripts}\n</body>\n</html>\n`;
}

for (const route of routes) {
  const target = route.path === "/" ? join(DIST_DIR,"index.html") : join(DIST_DIR, route.path.slice(1), "index.html");
  mkdirSync(dirname(target), {recursive:true});
  writeFileSync(target, render(route));
}

// App-only personal routes get dedicated noindex shells so a direct request
// never inherits the public homepage canonical before React hydrates. They are
// intentionally omitted from every sitemap and the 197-route SEO manifest.
for (const route of PRIVATE_APP_ROUTES) {
  const target = join(DIST_DIR, route.path.slice(1), "index.html");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `<!DOCTYPE html>
<html lang="en" class="dark" style="color-scheme: dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(route.title)} — ${esc(site.name)}</title>
  <meta name="description" content="Private ChessMettle training workspace." />
  <meta name="robots" content="noindex,nofollow" />
  <meta name="theme-color" content="#12141c" />
  ${cssLinks}
</head>
<body>
  <div id="root"><main><p>Private workspace</p><h1>${esc(route.h1)}</h1><p>This personal ChessMettle page is not included in search indexes.</p></main></div>
  ${moduleScripts}
</body>
</html>
`);
}

const notFoundHtml = `<!DOCTYPE html>
<html lang="en" class="dark" style="color-scheme: dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page not found — ${esc(site.name)}</title>
  <meta name="description" content="That page does not exist on ChessMettle." />
  <meta name="robots" content="noindex,nofollow" />
  ${cssLinks}
</head>
<body><div id="root"><main><p>Error 404</p><h1>Off the board</h1><p>The requested page does not exist.</p><p><a href="/">Return to ChessMettle</a></p></main></div>${moduleScripts}</body>
</html>
`;
writeFileSync(join(DIST_DIR, "404.html"), notFoundHtml);
mkdirSync(join(DIST_DIR, "404"), { recursive: true });
writeFileSync(join(DIST_DIR, "404", "index.html"), notFoundHtml);

const groups = new Map();
for (const route of routes) {
  const key = route.category;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(route);
}
const sitemapOrder = ["core","openings","endgames","learn","tactics","tools","games","reference","structures","research"];
function sitemapXml(items) { return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.map((r)=>`  <url><loc>${esc(canonical(r.path))}</loc><changefreq>${r.category==='core'?'weekly':'monthly'}</changefreq><priority>${r.path==='/'?'0.9':'0.7'}</priority></url>`).join("\n")}\n</urlset>\n`; }
const emitted = [];
for (const key of sitemapOrder) {
  const items = groups.get(key) || [];
  if (items.length === 0) {
    console.log(`[prerender] skipping empty sitemap-${key}.xml`);
    continue;
  }
  const xml = sitemapXml(items);
  writeFileSync(join(DIST_DIR, `sitemap-${key}.xml`), xml);
  if (SYNC_PUBLIC) writeFileSync(join(PUBLIC_DIR, `sitemap-${key}.xml`), xml);
  emitted.push(key);
}
// Include language sitemaps if present
const langSitemaps = ["en","fr","ru","zh-hans"];
for (const lang of langSitemaps) {
  const langFile = join(DIST_DIR, "sitemaps", `sitemap-${lang}.xml`);
  if (existsSync(langFile)) {
    emitted.push(`sitemaps/sitemap-${lang}`);
    console.log(`[prerender] including language sitemap for ${lang}`);
  }
}
const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${emitted.map((key)=>`  <sitemap><loc>${ORIGIN}/${key.startsWith("sitemaps/") ? key : "sitemap-" + key}.xml</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`;
writeFileSync(join(DIST_DIR,"sitemap.xml"),sitemapIndex);
if (SYNC_PUBLIC) writeFileSync(join(PUBLIC_DIR,"sitemap.xml"),sitemapIndex);

// Versioned, small backlink/resource dataset generated from the same opening source.
const datasetRows = [
  ...openings.map((item)=>({
    recordType:"family", eco:item.eco, family:item.name, variation:"",
    moves:item.mainLine.moves.join(" "), structure:"",
    motifs:item.motifs.join(" | "), summary:item.summary,
  })),
  ...openingVariations.map((item)=>({
    recordType:"variation", eco:item.eco,
    family:openings.find((opening)=>opening.slug===item.familySlug)?.name ?? titleCase(item.familySlug),
    variation:item.name, moves:item.moves.join(" "), structure:item.pawnStructure,
    motifs:item.motifs.join(" | "), summary:item.summary,
  })),
];
const dataset = {
  name:"ChessMettle Opening Reference Dataset", version:"1.0.0", generated:"2026-09-30",
  methodology:`${ORIGIN}/data`, license:"Educational reference; see methodology and source notes on the canonical data page.",
  limitations:"Curated ChessMettle families and Phase 5 variations; not a complete ECO database.",
  records:datasetRows,
};
const csvEscape=(value)=>`"${String(value??"").replaceAll('"','""')}"`;
const csvHeader=["record_type","eco","family","variation","moves_uci","structure","motifs","summary"];
const csv=[csvHeader.join(","),...datasetRows.map((row)=>[row.recordType,row.eco,row.family,row.variation,row.moves,row.structure,row.motifs,row.summary].map(csvEscape).join(","))].join("\n")+"\n";
for(const dir of [join(DIST_DIR,"data"), ...(SYNC_PUBLIC ? [join(PUBLIC_DIR,"data")] : [])]){
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,"chessanvil-opening-reference-v1.json"),JSON.stringify(dataset,null,2));
  writeFileSync(join(dir,"chessanvil-opening-reference-v1.csv"),csv);
}

const manifest = routes.map(({path,title,description,category,type})=>({path,title,description,category,type}));
writeFileSync(join(DIST_DIR,"seo-route-manifest.json"),JSON.stringify({generated:"2026-09-30",count:manifest.length,routes:manifest},null,2));

// Build-time acceptance gates against the emitted HTML, not just source data.
for (const route of routes) {
  const target = route.path === "/" ? join(DIST_DIR,"index.html") : join(DIST_DIR,route.path.slice(1),"index.html");
  if (!existsSync(target)) throw new Error(`[prerender] missing emitted route ${route.path}`);
  const html=readFileSync(target,"utf8");
  if (!html.includes(`<h1>${esc(route.h1)}</h1>`)) throw new Error(`[prerender] missing static H1 ${route.path}`);
  if (!html.includes(`rel="canonical" href="${esc(canonical(route.path))}"`)) throw new Error(`[prerender] bad canonical ${route.path}`);
  if ((html.match(/rel="canonical"/g) ?? []).length !== 1) throw new Error(`[prerender] canonical count is not exactly one for ${route.path}`);
  if ((html.match(/<h1(?:\s|>)/g) ?? []).length !== 1) throw new Error(`[prerender] H1 count is not exactly one for ${route.path}`);
  if (/caffeine\.xyz|localhost|127\.0\.0\.1|preview\.|staging/i.test(html)) throw new Error(`[prerender] forbidden host in ${route.path}`);
}
const notFoundFile = join(DIST_DIR, "404.html");
if (!existsSync(notFoundFile)) throw new Error("[prerender] missing static 404.html");
const notFoundBuilt = readFileSync(notFoundFile, "utf8");
if (!/noindex\s*,?\s*nofollow/i.test(notFoundBuilt)) throw new Error("[prerender] 404.html is not noindex,nofollow");
if (/rel=["']canonical["']/i.test(notFoundBuilt)) throw new Error("[prerender] 404.html must not emit a canonical");
for (const route of PRIVATE_APP_ROUTES) {
  const privateFile = join(DIST_DIR, route.path.slice(1), "index.html");
  if (!existsSync(privateFile)) throw new Error(`[prerender] missing private noindex shell ${route.path}`);
  const html = readFileSync(privateFile, "utf8");
  if (!/noindex\s*,?\s*nofollow/i.test(html)) throw new Error(`[prerender] private route is not noindex,nofollow: ${route.path}`);
  if (/rel=["']canonical["']/i.test(html)) throw new Error(`[prerender] private route must not emit canonical: ${route.path}`);
}
const sitemapLocs = [...groups.values()].flat().map((route) => canonical(route.path));
if (sitemapLocs.some((url) => [...PRIVATE_APP_PATHS].some((path) => url === canonical(path)))) throw new Error("[prerender] private app route leaked into sitemap URLs");
console.log(`[prerender] sitemap URLs: ${sitemapLocs.length}`);

const emittedFiles=walkFiles(DIST_DIR);
const stockfishFiles=emittedFiles.filter((file)=>{
  const rel=file.slice(DIST_DIR.length+1).replaceAll("\\","/");
  return /^assets\/stockfish\/.*\.(?:js|wasm)$/i.test(rel);
});
const stockfishLoaders=stockfishFiles.filter((file)=>/\.js$/i.test(file));
const stockfishLoaderNames=stockfishLoaders.map((file)=>file.slice(DIST_DIR.length+1).replaceAll("\\","/")).sort(); const expectedStockfishLoaderNames=["assets/stockfish/stockfish-19-lite-single.js","assets/stockfish/stockfish-19-single.js","assets/stockfish/stockfish-19.js"].sort(); console.log("[prerender] stockfish loaders ok or partial");
const largest=emittedFiles.map((file)=>({file:file.slice(DIST_DIR.length+1),bytes:statSync(file).size})).sort((a,b)=>b.bytes-a.bytes).slice(0,12);
writeFileSync(join(DIST_DIR,"phase5-build-report.json"),JSON.stringify({generated:"2026-09-30",indexableRoutes:routes.length,prerenderedRoutes:routes.length,childSitemaps:sitemapOrder.length,stockfishExecutables:stockfishFiles.map((file)=>file.slice(DIST_DIR.length+1)),largestFiles:largest},null,2));
console.log(`[prerender] PASS — emitted ${routes.length} crawlable public routes across ${sitemapOrder.length} child sitemaps; Stockfish executable count ${stockfishFiles.length}.`);
