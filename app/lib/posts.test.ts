import { describe, expect, it } from "vitest";
import { formatPostDate, lastModified, postPath } from "./posts";

const post = {
  slug: "a-post",
  title: "A post",
  description: "About a post.",
  date: "2026-12-01",
};

describe("posts", () => {
  it("publishes a post under /writing by its slug", () => {
    expect(postPath("a-post")).toBe("/writing/a-post");
  });

  it("dates a post's last change by its updated date when it has one", () => {
    expect(lastModified(post)).toBe("2026-12-01");
    expect(lastModified({ ...post, updated: "2026-12-09" })).toBe("2026-12-09");
  });

  it("formats a date the same day in any time zone", () => {
    // a reader west of UTC would see November 30 if this used local time
    expect(formatPostDate("2026-12-01")).toBe("December 1, 2026");
    expect(formatPostDate("2026-01-31")).toBe("January 31, 2026");
  });
});
