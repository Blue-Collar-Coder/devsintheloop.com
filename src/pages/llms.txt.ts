import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { podcast } from "../lib/podcast";

export const GET: APIRoute = async ({ site }) => {
  const hosts = await getCollection("hosts");
  hosts.sort((a, b) => a.data.name.localeCompare(b.data.name));
  const hostNames = hosts.map(({ data }) => data.name).join(", ");

  const episodes = await getCollection("episodes");
  episodes.sort((a, b) => b.data.number - a.data.number);

  const episodeLinks = episodes.map(({ data }) => {
    const title = data.title.replace(/\s+/g, " ").trim().replace(/[\\[\]]/g, "\\$&");
    const date = data.date.toISOString().slice(0, 10);
    const teaser = data.teaser?.replace(/\s+/g, " ").trim();
    const url = new URL(`/episodes/${data.number}/`, site);
    return `- [Episode ${data.number}: ${title}](${url}): ${date}${teaser ? `. ${teaser}` : ""}`;
  });

  const markdown = [
    `# ${podcast.name}`,
    "",
    `> ${podcast.tagline} Hosted by ${hostNames}.`,
    "",
    `Formerly known as ${podcast.formerName}, the show covers AI coding tools, software development news, web technologies, and the future of software engineering. New episodes are released weekly. Episode pages provide show notes, related links, listening options, and timestamps when available.`,
    "",
    "## Main pages",
    "",
    `- [Home](${new URL("/", site)}): Latest episodes and podcast overview.`,
    `- [All episodes](${new URL("/episodes/", site)}): Complete episode archive, newest first.`,
    `- [About](${new URL("/about/", site)}): Host biographies, sponsorship information, and audience statistics.`,
    "",
    "## Listen and subscribe",
    "",
    `- [RSS feed](${podcast.platforms.rss}): Podcast feed with episode metadata and audio.`,
    `- [YouTube](${podcast.platforms.youtube}): Video episodes.`,
    `- [Apple Podcasts](${podcast.platforms.apple}): Audio episodes.`,
    `- [Spotify](${podcast.platforms.spotify}): Audio episodes.`,
    "",
    "## Episodes",
    "",
    ...episodeLinks,
    ""
  ].join("\n");

  return new Response(markdown, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
