import assert from "node:assert/strict";
import { test } from "node:test";
import { instaEmbed } from "./videos.ts";

test("an Instagram post or reel link becomes its embed address; anything else is null", () => {
  assert.equal(instaEmbed("https://www.instagram.com/reel/DRx1aB-c_9/?igsh=abc"), "https://www.instagram.com/reel/DRx1aB-c_9/embed/");
  assert.equal(instaEmbed("https://instagram.com/reels/XYZ123"), "https://www.instagram.com/reel/XYZ123/embed/");
  assert.equal(instaEmbed("https://www.instagram.com/ourcml/p/ABC/"), "https://www.instagram.com/p/ABC/embed/");
  assert.equal(instaEmbed("https://www.instagram.com/ourcml/"), null);
  assert.equal(instaEmbed("https://youtu.be/abc"), null);
});
