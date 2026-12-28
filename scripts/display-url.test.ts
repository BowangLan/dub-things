import { expect, test } from "bun:test";
import { displayUrl } from "../lib/utils";

test("displayUrl strips scheme, query, hash, and trailing slashes", () => {
  expect(displayUrl("https://example.org")).toBe("example.org");
  expect(displayUrl("https://example.org/")).toBe("example.org");
  expect(displayUrl("http://example.org/1")).toBe("example.org/1");
  expect(displayUrl("https://example.org/app/demo/")).toBe(
    "example.org/app/demo",
  );
  expect(displayUrl("https://www.example.org/path?ref=home#top")).toBe(
    "www.example.org/path",
  );
  expect(displayUrl("https://example.org:8080/demo")).toBe(
    "example.org:8080/demo",
  );
  expect(displayUrl("")).toBe("");
});
