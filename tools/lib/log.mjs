import fs from "node:fs";
import path from "node:path";
import util from "node:util";

/**
 * Mirror everything the script prints into a log file, so a long background
 * run can be watched live in an editor. Truncates the file at startup.
 */
export function teeConsole(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "");

  for (const level of ["log", "warn", "error"]) {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      const line = util.format(...args);
      fs.appendFileSync(file, `${line}\n`);
      original(...args);
    };
  }

  return file;
}
