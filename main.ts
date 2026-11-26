import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "You've reached Miso. I'm asleep in the box, not the bed. Leave a message after the meow — or just open the tuna.";

const OUT_DIR = "/output";
const OUT_FILE = `${OUT_DIR}/entry.txt`;

function validate(text: string): void {
  // Fail fast on anything the gate would refuse.
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Error("entry must not start with a BOM");
  }
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code < 0x20 && ch !== "\t") {
      throw new Error(`entry contains a control character U+${code.toString(16).padStart(4, "0")}`);
    }
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > 4 * 120) {
    throw new Error(`entry is ${bytes} bytes, over the 480-byte sanity cap`);
  }
  if (text.length < 1 || text.length > 120) {
    throw new Error(`entry must be 1-120 characters, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line");
  }
}

function emptyOutputDir(): void {
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
    return;
  }
  // Empty the CONTENTS only: /output is a mounted directory, never remove it.
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(`${OUT_DIR}/${name}`, { recursive: true, force: true });
  }
}

function main(): void {
  validate(ENTRY);
  emptyOutputDir();
  writeFileSync(OUT_FILE, ENTRY, "utf8");
  const back = readFileSync(OUT_FILE, "utf8");
  if (back !== ENTRY) {
    throw new Error("read-back mismatch: entry.txt does not hold exactly the entry");
  }
  const sha = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${OUT_FILE} (${back.length} chars, sha256 ${sha})`);
}

main();
