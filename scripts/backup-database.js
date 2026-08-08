const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const databaseUrl = new URL(process.env.DATABASE_URL);
const backupDirectory = path.resolve(process.cwd(), "backups");
fs.mkdirSync(backupDirectory, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const filename = `hotel-pj-${stamp}.dump`;
const containerHost = ["localhost", "127.0.0.1"].includes(databaseUrl.hostname) ? "host.docker.internal" : databaseUrl.hostname;
const args = [
  "run", "--rm", "-e", "PGPASSWORD",
  "-v", `${backupDirectory}:/backups`, "postgres:18-alpine", "pg_dump",
  "-h", containerHost, "-p", databaseUrl.port || "5432", "-U", decodeURIComponent(databaseUrl.username),
  "-d", databaseUrl.pathname.slice(1), "-Fc", "-f", `/backups/${filename}`,
];
const result = spawnSync("docker", args, {
  stdio: "inherit",
  env: { ...process.env, PGPASSWORD: decodeURIComponent(databaseUrl.password) },
});
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Backup created: ${path.join(backupDirectory, filename)}`);

const retentionDays = Number.parseInt(process.env.BACKUP_RETENTION_DAYS || "", 10);
if (Number.isInteger(retentionDays) && retentionDays > 0) {
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  for (const entry of fs.readdirSync(backupDirectory, { withFileTypes: true })) {
    if (!entry.isFile() || !/^hotel-pj-.*\.dump$/.test(entry.name) || entry.name === filename) continue;
    const candidate = path.join(backupDirectory, entry.name);
    if (fs.statSync(candidate).mtimeMs < cutoff) {
      fs.unlinkSync(candidate);
      console.log(`Removed expired backup: ${candidate}`);
    }
  }
}
