const target = process.argv[2] || process.env.HEALTHCHECK_URL || "http://localhost:3000/api/health";
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 10_000);

fetch(target, { signal: controller.signal, redirect: "error" })
  .then(async (response) => {
    const body = await response.json();
    if (!response.ok || body.status !== "ok" || body.database !== "connected") {
      throw new Error(`Unhealthy response (${response.status}): ${JSON.stringify(body)}`);
    }
    console.log(`Healthy: ${target}`);
  })
  .catch((error) => {
    console.error(`Health check failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(timeout));
