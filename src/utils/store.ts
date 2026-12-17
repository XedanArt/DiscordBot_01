/**
 * Petit magasin JSON en mémoire, persisté à la demande.
 * Utilisé pour les données faiblement volumineuses (avertissements,
 * rôles par réaction…). Le cache évite de relire le disque à chaque fois.
 *
 * Les fichiers sont écrits à côté de index.js compilé (dossier src/).
 */

import fs from "fs";
import path from "path";

const cache = new Map<string, Record<string, any>>();

function filePath(name: string): string {
  return path.join(__dirname, name + ".json");
}

/** Charge (et met en cache) un fichier JSON. Retourne {} s'il n'existe pas. */
export function loadJSON<T = Record<string, any>>(name: string): T {
  if (!cache.has(name)) {
    const file = filePath(name);
    let data: Record<string, any> = {};
    try {
      if (fs.existsSync(file)) {
        data = JSON.parse(fs.readFileSync(file, "utf8"));
      }
    } catch (err) {
      console.error(`Store : impossible de lire ${name}.json, il sera recréé :`, err);
    }
    cache.set(name, data);
  }
  return cache.get(name) as T;
}

/** Écrit sur disque le contenu en cache d'un store. */
export function saveJSON(name: string): void {
  const data = cache.get(name);
  if (!data) return;
  try {
    fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(`Store : impossible d'écrire ${name}.json :`, err);
  }
}