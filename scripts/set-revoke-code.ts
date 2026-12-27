import { setRevokeCode } from "../lib/db/revoke";

const id = Bun.argv[2];
if (!id || process.stdin.isTTY) {
  console.error("Supply the project ID as an argument and the code via stdin.");
  process.exit(1);
}
const code = (await Bun.stdin.text()).replace(/\r?\n$/, "");
if (!(await setRevokeCode(id, code))) {
  console.error(
    "Check the code (1–256 characters) and that the project is visible and unclaimed.",
  );
  process.exit(1);
}
console.log("Revoke code set for", id);
