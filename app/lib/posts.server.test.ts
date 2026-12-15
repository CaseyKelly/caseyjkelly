import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPost,
  getPostSlugs,
  getPosts,
  hasPosts,
  parsePost,
} from "./posts.server";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "posts-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** A post's file contents: the given frontmatter lines, then its body. */
const source = (frontmatter: string[], body = "Hello.\n") =>
  ["---", ...frontmatter, "---", "", body].join("\n");

/** Writes <slug>.md into the posts folder under test. */
async function post(slug: string, frontmatter: string[], body?: string) {
  await writeFile(path.join(dir, `${slug}.md`), source(frontmatter, body));
}

const valid = [
  "title: A post",
  "description: What the post is about.",
  "date: 2026-12-01",
];

describe("getPostSlugs", () => {
  it("has no posts when there's no posts folder", () => {
    expect(getPostSlugs(path.join(dir, "missing"))).toEqual([]);
  });

  it("takes each Markdown file's name as its slug and ignores other files", async () => {
    await post("first-post", valid);
    await writeFile(path.join(dir, ".gitkeep"), "");
    await writeFile(path.join(dir, "notes.txt"), "");

    expect(getPostSlugs(dir)).toEqual(["first-post"]);
  });

  it.each(["My Post", "my_post", "-post", "post-", "my--post"])(
    "rejects %j as a file name, since it becomes the URL",
    async (name) => {
      await writeFile(path.join(dir, `${name}.md`), source(valid));

      expect(() => getPostSlugs(dir)).toThrow(
        `posts/${name}.md: the file name becomes the post's URL`,
      );
    },
  );
});

describe("hasPosts", () => {
  it("is false with no posts folder or an empty one", async () => {
    expect(hasPosts(path.join(dir, "missing"))).toBe(false);
    await writeFile(path.join(dir, ".gitkeep"), "");
    expect(hasPosts(dir)).toBe(false);
  });

  it("is true once there's a post", async () => {
    await post("first-post", valid);

    expect(hasPosts(dir)).toBe(true);
  });
});

describe("getPosts", () => {
  it("lists posts newest first", async () => {
    await post("older", [...valid.slice(0, 2), "date: 2026-11-02"]);
    await post("newest", [...valid.slice(0, 2), "date: 2026-12-09"]);
    await post("middle", [...valid.slice(0, 2), "date: 2026-12-01"]);

    expect(getPosts(dir).map((p) => p.slug)).toEqual([
      "newest",
      "middle",
      "older",
    ]);
  });

  it("orders posts from the same day by slug, so builds are stable", async () => {
    await post("b-post", valid);
    await post("a-post", valid);

    expect(getPosts(dir).map((p) => p.slug)).toEqual(["a-post", "b-post"]);
  });

  it("returns metadata without rendering bodies", async () => {
    await post("a-post", [...valid, "updated: 2026-12-05"]);

    expect(getPosts(dir)).toEqual([
      {
        slug: "a-post",
        title: "A post",
        description: "What the post is about.",
        date: "2026-12-01",
        updated: "2026-12-05",
      },
    ]);
  });

  it("fails on a malformed post rather than skipping it", async () => {
    await post("a-post", valid);
    await post("broken", ["title: Broken"]);

    expect(() => getPosts(dir)).toThrow("posts/broken.md");
  });
});

describe("getPost", () => {
  it("renders the Markdown body to HTML", async () => {
    await post(
      "a-post",
      valid,
      "Some **bold** text.\n\n## A section\n\n- one\n- two\n",
    );

    const result = getPost("a-post", dir);

    expect(result).toMatchObject({ slug: "a-post", title: "A post" });
    expect(result?.html).toContain("<p>Some <strong>bold</strong> text.</p>");
    expect(result?.html).toContain("<h2>A section</h2>");
    expect(result?.html).toContain("<li>one</li>");
  });

  it("renders GitHub-flavored Markdown such as fenced code", async () => {
    await post("a-post", valid, "```ts\nconst x = 1 < 2;\n```\n");

    expect(getPost("a-post", dir)?.html).toContain(
      '<pre><code class="language-ts">const x = 1 &lt; 2;\n</code></pre>',
    );
  });

  it("has no post for an unknown slug", async () => {
    await post("a-post", valid);

    expect(getPost("another-post", dir)).toBeUndefined();
  });

  it("never reads outside the posts folder", async () => {
    const posts = path.join(dir, "posts");
    await mkdir(posts);
    await writeFile(path.join(posts, "a-post.md"), source(valid));
    await writeFile(path.join(dir, "secret.md"), source(valid));

    expect(getPost("a-post", posts)).toBeDefined();
    expect(getPost("../secret", posts)).toBeUndefined();
  });
});

describe("parsePost", () => {
  it("splits the frontmatter from the body", () => {
    expect(parsePost("a-post", source(valid, "# Body\n"))).toEqual({
      meta: {
        slug: "a-post",
        title: "A post",
        description: "What the post is about.",
        date: "2026-12-01",
      },
      body: "\n# Body\n",
    });
  });

  it("reads quoted values, such as a title with a colon", () => {
    const { meta } = parsePost(
      "a-post",
      source([
        'title: "Testing: what I learned"',
        "description: 'It''s quoted.'",
        'date: "2026-12-01"',
      ]),
    );

    expect(meta.title).toBe("Testing: what I learned");
    expect(meta.description).toBe("It's quoted.");
    expect(meta.date).toBe("2026-12-01");
  });

  it("needs frontmatter at the top of the file", () => {
    expect(() => parsePost("a-post", "# Just a body\n")).toThrow(
      "posts/a-post.md: start the file with frontmatter",
    );
  });

  it.each(["title", "description", "date"])("needs a %s", (key) => {
    const without = valid.filter((line) => !line.startsWith(`${key}:`));

    expect(() => parsePost("a-post", source(without))).toThrow(
      `posts/a-post.md: frontmatter needs a ${key}`,
    );
  });

  it("rejects a blank title", () => {
    expect(() =>
      parsePost("a-post", source(['title: "  "', ...valid.slice(1)])),
    ).toThrow("frontmatter needs a title");
  });

  it.each(["12/01/2026", "2026-12-1", "December 1, 2026", "2026-02-30"])(
    "rejects %j as a date",
    (date) => {
      expect(() =>
        parsePost("a-post", source([...valid.slice(0, 2), `date: ${date}`])),
      ).toThrow("date must be a date like 2026-12-10");
    },
  );

  it("takes an optional updated date", () => {
    const { meta } = parsePost(
      "a-post",
      source([...valid, "updated: 2026-12-05"]),
    );

    expect(meta.updated).toBe("2026-12-05");
  });

  it("rejects an updated date before the publication date", () => {
    expect(() =>
      parsePost("a-post", source([...valid, "updated: 2026-11-30"])),
    ).toThrow("updated can't be before date");
  });

  it("names the file when the frontmatter isn't valid YAML", () => {
    expect(() =>
      parsePost("a-post", source(["title: [unclosed", ...valid.slice(1)])),
    ).toThrow("posts/a-post.md: invalid frontmatter");
  });
});
