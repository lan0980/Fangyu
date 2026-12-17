const assert = require("node:assert/strict");
const { command, extract } = require("../examples/cloud-status.cjs");
const id = "i-example";
assert.throws(() => command("aws", "--profile", id));
assert.throws(() => command("aliyun", "cn-hangzhou", "bad;name"));
assert.throws(() => command("other", "ap-hongkong", id));
assert.equal(
  extract("aliyun", id, {
    InstanceStatuses: {
      InstanceStatus: [{ InstanceId: id, Status: "Running" }],
    },
  }),
  "running",
);
assert.equal(
  extract("tencent", id, {
    Response: {
      InstanceStatusSet: [{ InstanceId: id, InstanceState: "STOPPED" }],
    },
  }),
  "stopped",
);
const row = {
  InstanceId: id,
  InstanceState: { Name: "running" },
  SystemStatus: { Status: "ok" },
  InstanceStatus: { Status: "ok" },
};
const data = { InstanceStatuses: [row] };
assert.equal(extract("aws", "other", data), "unknown");
assert.equal(extract("aws", id, data), "passed");
row.InstanceStatus.Status = "impaired";
assert.equal(extract("aws", id, data), "impaired");
delete row.InstanceStatus;
assert.equal(extract("aws", id, data), "unknown");
console.log("Instance status fixtures OK");
