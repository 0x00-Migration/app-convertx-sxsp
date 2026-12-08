import { execFile } from "node:child_process";

import { version } from "../../../package.json";

console.log(`ConvertX v${version}`);

const report = (command: string, args: string[], pattern: RegExp, label: string) => {
  try {
    const child = execFile(command, args, (error, stdout) => {
      if (error) {
        console.error(`${label} is not available: ${error.message}`);
        return;
      }
      console.log(`${label} ${stdout.match(pattern)?.[1] ?? "unknown"}`);
    });
    child?.on("error", (error) => {
      console.error(`${label} is not available: ${error.message}`);
    });
  } catch (error) {
    console.error(`${label} is not available: ${(error as Error).message}`);
  }
};

report("ffmpeg", ["-version"], /version ([\w+.-]+)/, "FFmpeg");
report("pandoc", ["-v"], /pandoc ([\d.]+)/, "Pandoc");
