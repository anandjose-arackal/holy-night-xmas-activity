// The day's video, on its own page after the story text, posted on Instagram (one link per site). Keyed by the internal day:
// 1-2 are the trial days, 3 = 1 December, 10 = 8 December. `sec` is the video's length:
// the "story done" XP button unlocks once that much time has passed with the story open and the tab visible.
// shortcut: Instagram embeds cannot tell the page when the video ends, so this is a timer, not proof of watching.
// A day with no link for the site keeps the plain story. `title` heads the video page (else the story's title).
export type DayVideo = { sec: number; kerala?: string; thamarassery?: string; title?: string };

export const DAY_VIDEOS: Record<number, DayVideo> = {
  1: { sec: 60 },
  2: { sec: 73 },
  3: { sec: 72 },
  4: { sec: 79 },
  5: { sec: 76 },
  6: { sec: 74 },
  7: { sec: 74 },
  8: { sec: 109 },
  9: { sec: 71 },
  10: { sec: 87, kerala: "https://www.instagram.com/reel/DgqFtE1zYTb/", thamarassery: "https://www.instagram.com/reel/DgqFtE1zYTb/" },
  13: {
    sec: 101,
    title: "കുമ്പസാരിക്കാൻ അവസാന ദിവസം വരെ കാത്തിരിക്കണോ?",
    kerala: "https://www.instagram.com/reel/DgyVXrcyoDu/",
    thamarassery: "https://www.instagram.com/reel/DgyVXrcyoDu/",
  },
};

/** "https://www.instagram.com/reel/ABC/?igsh=..." -> "https://www.instagram.com/reel/ABC/embed/" (null if not a post link). */
export function instaEmbed(url: string): string | null {
  const m = url.match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);
  return m ? `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed/` : null;
}
