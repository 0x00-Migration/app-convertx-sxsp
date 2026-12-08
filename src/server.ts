import { randomUUID } from "node:crypto";
import {
  chmodSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join, delimiter } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

// The runtime gives the backend ACDE_APP_DATA as working directory. Resolving
// it explicitly keeps data independent from the process directory.
const dataDir = process.env.ACDE_APP_DATA ?? process.cwd();

mkdirSync(dataDir, { recursive: true });
mkdirSync(join(dataDir, "uploads"), { recursive: true });
mkdirSync(join(dataDir, "output"), { recursive: true });

// ConvertX sets the auth cookie with Secure unless HTTP_ALLOWED is true. The
// app origin is http://acde.local, so a Secure cookie would never be sent.
process.env.HTTP_ALLOWED = process.env.HTTP_ALLOWED ?? "true";
process.env.ACCOUNT_REGISTRATION = process.env.ACCOUNT_REGISTRATION ?? "true";
process.env.ALLOW_UNAUTHENTICATED = process.env.ALLOW_UNAUTHENTICATED ?? "false";
// History is part of the app's core functionality, so keep conversions instead
// of deleting them after the upstream default of 24 hours.
process.env.AUTO_DELETE_EVERY_N_HOURS = process.env.AUTO_DELETE_EVERY_N_HOURS ?? "0";
process.env.BRANDING = process.env.BRANDING ?? "ConvertX";
process.env.DB_PATH = process.env.DB_PATH ?? join(dataDir, "convertx.sqlite");

const secretFile = join(dataDir, "jwt-secret");
if (!process.env.JWT_SECRET) {
  if (existsSync(secretFile)) {
    process.env.JWT_SECRET = readFileSync(secretFile, "utf8").trim();
  } else {
    const secret = randomUUID();
    writeFileSync(secretFile, secret, { mode: 0o600 });
    process.env.JWT_SECRET = secret;
  }
}

// ffmpeg and pandoc are shipped gzipped in the package. Extract them once into
// the app's data directory and put them first on PATH; upstream calls them by
// plain name. During development on macOS, use the tools installed locally.
const here = import.meta.dirname;
const toolArch = process.arch === "arm64" ? "arm64" : "x64";
const toolsDir = join(dataDir, ".tools", toolArch);
const packagedTools = [
  // Built package: backend/server.js next to web/.
  join(here, "..", "web", "tools"),
  // acdev dev, and a build started from the source tree.
  join(here, "..", "public", "tools"),
  join(process.cwd(), "public", "tools"),
].find((candidate) => existsSync(candidate));
const devTools = [
  join(here, "vendor", "dev-bin"),
  join(here, "..", "vendor", "dev-bin"),
  join(here, "..", "..", "vendor", "dev-bin"),
].find((candidate) => existsSync(candidate));

// The package ships one archive per Linux architecture, named
// <tool>-linux-<arch>.gz. process.arch is x64 or arm64.
const toolArchives: Record<string, string> = {
  ffmpeg: `ffmpeg-linux-${toolArch}.gz`,
  pandoc: `pandoc-linux-${toolArch}.gz`,
};

async function extractTool(name: string) {
  const gz = join(packagedTools ?? "", toolArchives[name] ?? "");
  const binary = join(toolsDir, name);
  if (!packagedTools || !existsSync(gz) || existsSync(binary)) return;

  const temporary = `${binary}.tmp-${randomUUID()}`;
  await pipeline(createReadStream(gz), createGunzip(), createWriteStream(temporary, { mode: 0o755 }));
  chmodSync(temporary, 0o755);
  renameSync(temporary, binary);
  console.log(`Extracted ${name} to ${binary}`);
}

if (process.platform === "linux") {
  mkdirSync(toolsDir, { recursive: true });
  await extractTool("ffmpeg");
  await extractTool("pandoc");
  process.env.PATH = `${toolsDir}${delimiter}${process.env.PATH ?? ""}`;
} else if (devTools) {
  process.env.PATH = `${devTools}${delimiter}${process.env.PATH ?? ""}`;
}

// A static import would be hoisted and would read env.ts before the settings
// above are in place, so ConvertX must be loaded after configuration.
await import("./convertx/index");
