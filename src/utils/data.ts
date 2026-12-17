import fs from "fs";
import path from "path";

const dataDir = path.join(__dirname, "../data");

export const dataBase: Record<string, string> = {};

export function loadDataFiles() {
  const files = fs.readdirSync(dataDir);

  for (const file of files) {
    const fullPath = path.join(dataDir, file);

    if (file.endsWith(".md") || file.endsWith(".txt")) {
      const key = file.replace(/\.(md|txt)$/i, "").toLowerCase();
      const content = fs.readFileSync(fullPath, "utf8");
      dataBase[key] = content;
    }
  }
}

/** Mots vides français + anglais à ignorer lors du scoring. */
const STOP_WORDS = new Set([
  "le", "la", "les", "un", "une", "des", "du", "de", "d", "l", "et", "en",
  "est", "dans", "sur", "pour", "avec", "au", "aux", "ce", "cet", "cette",
  "que", "qui", "quoi", "comment", "pourquoi", "quel", "quelle", "quels",
  "quelles", "the", "of", "and", "is", "in", "on", "a", "an", "to", "my",
  "your", "je", "tu", "il", "elle", "nous", "vous", "ils", "j", "s", "c",
  "n", "y", "à", "ou", "si", "ne", "pas", "plus", "tout", "tous", "me", "mon",
  "ma", "mes", "se", "son", "sa", "ses", "leur", "leurs", "est-ce", "quel"
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

/**
 * Trouve les fiches pertinentes pour une question via un score par mots-clés :
 *  - le nom de la fiche présent dans la question vaut très cher
 *  - chaque mot-clé de la question trouvé dans le CONTENU de la fiche rapporte
 *    (avec un bonus si le mot-clé est aussi dans le nom/titre)
 */
export function findRelevantData(question: string): string[] {
  const lower = question.toLowerCase();
  const keywords = tokenize(question);

  const scored: { key: string; content: string; score: number }[] = [];

  for (const key of Object.keys(dataBase)) {
    let score = 0;

    // Le nom de la fiche apparaît-il dans la question ?
    if (lower.includes(key)) {
      score += 10;
    }

    // Mots-clés de la question présents dans le contenu de la fiche
    const content = dataBase[key];
    const contentLower = content.toLowerCase();
    for (const word of keywords) {
      if (contentLower.includes(word)) {
        score += key.includes(word) ? 3 : 1;
      }
    }

    if (score > 0) {
      scored.push({ key, content, score });
    }
  }

  // Les meilleures fiches d'abord, plafonnées à 3 pour ne pas saturer le contexte
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(s => s.content);
}