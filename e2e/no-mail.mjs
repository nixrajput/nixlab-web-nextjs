// The test server loads this first. Whatever a test does, no request can reach the mail service.
import { Server } from "node:http";

const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const { hostname } = new URL(input instanceof Request ? input.url : input);
  if (hostname.endsWith("resend.com") || hostname === "mail-check.invalid") {
    throw Object.assign(new Error("No mail in tests"), { name: "BlockedInTests" });
  }
  return realFetch(input, init);
};

// Playwright waits for a good answer here before it starts a test, so without this guard no test runs.
// The check uses a name that cannot exist, so it is safe even when the guard does not work.
const { emit } = Server.prototype;
Server.prototype.emit = function (event, request, response) {
  if (event !== "request" || request.url !== "/no-mail-check") return emit.apply(this, arguments);
  globalThis.fetch("https://mail-check.invalid").then(
    () => response.writeHead(500).end(),
    (error) => response.writeHead(error.name === "BlockedInTests" ? 200 : 500).end(error.name),
  );
  return true;
};
