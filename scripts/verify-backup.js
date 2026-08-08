const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const backupDirectory = path.resolve(process.cwd(), "backups");
const requested = process.argv[2];
const backups = fs.existsSync(backupDirectory)
  ? fs.readdirSync(backupDirectory).filter((name) => /^hotel-pj-.*\.dump$/.test(name))
  : [];
const filename = requested
  ? path.basename(requested)
  : backups.sort((left, right) =>
      fs.statSync(path.join(backupDirectory, right)).mtimeMs -
      fs.statSync(path.join(backupDirectory, left)).mtimeMs,
    )[0];

if (!filename || !backups.includes(filename)) {
  console.error("Backup not found. Pass a filename from the backups directory or create a backup first.");
  process.exit(1);
}

const result = spawnSync(
  "docker",
  ["run", "--rm", "-v", `${backupDirectory}:/backups:ro`, "postgres:18-alpine", "pg_restore", "-l", `/backups/${filename}`],
  { stdio: "inherit" },
);
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Backup verified: ${path.join(backupDirectory, filename)}`);
