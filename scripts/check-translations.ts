import { readFile } from "node:fs/promises";

const english = JSON.parse(await readFile(new URL("../messages/en.json", import.meta.url), "utf8")) as Record<string, unknown>;
const kannada = JSON.parse(await readFile(new URL("../messages/kn.json", import.meta.url), "utf8")) as Record<string, unknown>;
const missingInKannada = Object.keys(english).filter((key) => !(key in kannada));
const missingInEnglish = Object.keys(kannada).filter((key) => !(key in english));
if (missingInKannada.length || missingInEnglish.length) {
  console.error(JSON.stringify({ missingInKannada, missingInEnglish }, null, 2));
  process.exitCode = 1;
} else {
  console.info(`Translation keys match (${Object.keys(english).length} keys).`);
}
