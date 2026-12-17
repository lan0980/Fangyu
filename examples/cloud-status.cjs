// Run on a trusted machine with ONE official CLI configured for read-only access.
// stdout is a public-safe snapshot. Never publish the CLI response or stderr.
const { execFileSync } = require("node:child_process");

function command(provider, region, id) {
  if (
    !/^[a-z0-9][a-z0-9-]{1,50}$/.test(region) ||
    !/^[a-zA-Z0-9][a-zA-Z0-9-]{1,79}$/.test(id)
  )
    throw Error("Check region and instance ID");
  switch (provider) {
    case "aws":
      return [
        "aws",
        "ec2",
        "describe-instance-status",
        "--region",
        region,
        "--instance-ids",
        id,
        "--include-all-instances",
        "--output",
        "json",
        "--no-cli-pager",
      ];
    case "aliyun":
      return [
        "aliyun",
        "ecs",
        "DescribeInstanceStatus",
        "--region",
        region,
        "--RegionId",
        region,
        "--InstanceId.1",
        id,
      ];
    case "tencent":
      return [
        "tccli",
        "cvm",
        "DescribeInstancesStatus",
        "--region",
        region,
        "--InstanceIds",
        JSON.stringify([id]),
        "--output",
        "json",
      ];
    default:
      throw Error("Unsupported provider");
  }
}
function extract(provider, id, json) {
  const rows =
    provider === "aws"
      ? json.InstanceStatuses
      : provider === "aliyun"
        ? json.InstanceStatuses?.InstanceStatus
        : (json.Response || json).InstanceStatusSet;
  const row = rows?.find((item) => item.InstanceId === id);
  if (!row) return "unknown";
  const status =
    provider === "aws"
      ? row.InstanceState?.Name
      : provider === "aliyun"
        ? row.Status
        : row.InstanceState;
  if (!status) return "unknown";
  if (/^(stopped|terminated|shutdown|shutoff)$/i.test(status)) return "stopped";
  if (status.toLowerCase() !== "running") return "unknown";
  if (provider !== "aws") return "running";
  const checks = [row.InstanceStatus?.Status, row.SystemStatus?.Status];
  return checks.includes("impaired")
    ? "impaired"
    : checks.every((s) => s === "ok")
      ? "passed"
      : "unknown";
}
if (require.main === module) {
  const [provider, region, id] = process.argv.slice(2);
  try {
    const [cli, ...args] = command(provider, region, id);
    const raw = execFileSync(cli, args, {
      encoding: "utf8",
      timeout: 20000,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const state = extract(provider, id, JSON.parse(raw));
    console.log(
      JSON.stringify({
        schema: "fangyu.instance.v1",
        provider,
        state,
        checkedAt: Date.now(),
      }),
    );
  } catch {
    console.error(
      "Cannot generate snapshot. Check CLI, read permissions, region and instance ID.",
    );
    process.exitCode = 1;
  }
}
module.exports = { command, extract };
