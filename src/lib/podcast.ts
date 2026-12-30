import type { CollectionEntry } from "astro:content";
import showCover from "../assets/images/devs-in-the-loop.jpg";

export const podcast = {
  name: "Devs in the Loop",
  formerName: "Front-End Fire",
  tagline: "A weekly podcast (and coping mechanism) for developers figuring out the future of software development together.",
  platforms: {
    apple: "https://podcasts.apple.com/us/podcast/id1700169000",
    spotify: "https://open.spotify.com/show/0MFC3eW0j1U9HC5U1dUZ0Y",
    youtube: "https://www.youtube.com/@DevsInTheLoop",
    rss: "https://feeds.buzzsprout.com/2226499.rss",
    x: "https://x.com/DevsInTheLoop"
  }
};

export type SchemaNode = { "@type": string; [property: string]: unknown };
type Host = CollectionEntry<"hosts">;
type Episode = CollectionEntry<"episodes">["data"];

export function hostPath(host: Host) {
  return `/about/#${host.id}`;
}

export function hostPerson(host: Host, site: URL) {
  const url = new URL(hostPath(host), site).href;
  return {
    "@type": "Person",
    "@id": url,
    name: host.data.name,
    url,
    sameAs: [host.data.website]
  };
}

export function podcastReference(site: URL) {
  return {
    "@type": "PodcastSeries",
    "@id": new URL("/#podcast", site).href,
    name: podcast.name,
    url: new URL("/", site).href
  };
}

export function homepageStructuredData(site: URL, hosts: Host[]): SchemaNode[] {
  const series = podcastReference(site);
  const people = hosts.map((host) => hostPerson(host, site));

  return [
    {
      "@type": "WebSite",
      "@id": new URL("/#website", site).href,
      name: podcast.name,
      url: series.url,
      description: podcast.tagline,
      inLanguage: "en",
      about: { "@id": series["@id"] }
    },
    {
      ...series,
      alternateName: podcast.formerName,
      description: podcast.tagline,
      image: new URL(showCover.src, site).href,
      inLanguage: "en",
      webFeed: podcast.platforms.rss,
      creator: people.map((person) => ({ "@id": person["@id"] })),
      sameAs: [podcast.platforms.apple, podcast.platforms.spotify, podcast.platforms.youtube, podcast.platforms.x]
    },
    ...people
  ];
}

export function isoDuration(duration: string) {
  const seconds = duration.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return `PT${hours}H${minutes}M${seconds % 60}S`;
}

export function episodeBreadcrumbs(number: number) {
  return [
    { name: "Home", path: "/" },
    { name: "Episodes", path: "/episodes/" },
    { name: `Episode ${number}`, path: `/episodes/${number}/` }
  ];
}

export function episodeStructuredData(
  site: URL,
  episode: Episode,
  hosts: Host[],
  video?: { embedUrl: string; thumbnailUrl: string }
): SchemaNode[] {
  const url = new URL(`/episodes/${episode.number}/`, site).href;
  const episodeId = `${url}#episode`;
  const breadcrumbId = `${url}#breadcrumb`;
  const datePublished = episode.date.toISOString().slice(0, 10);
  const description = episode.description.trim();
  const duration = isoDuration(episode.duration);
  const people = hosts.map((host) => hostPerson(host, site));
  const guests = (episode.guests ?? []).map((guest) => ({
    "@type": "Person",
    name: guest.name,
    url: guest.url,
    description: guest.intro
  }));
  const media: SchemaNode[] = [];

  if (episode.audio) {
    media.push({
      "@type": "AudioObject",
      "@id": `${url}#audio`,
      name: episode.title,
      contentUrl: episode.audio,
      encodingFormat: "audio/mpeg",
      duration,
      encodesCreativeWork: { "@id": episodeId }
    });
  }

  if (video) {
    media.push({
      "@type": "VideoObject",
      "@id": `${url}#video`,
      name: episode.title,
      description: episode.teaser?.trim() || description,
      thumbnailUrl: video.thumbnailUrl,
      // The episode's release date is the available publication date for its video.
      uploadDate: episode.date.toISOString(),
      embedUrl: video.embedUrl,
      url: episode.youtube,
      creator: people.map((person) => ({ "@id": person["@id"] })),
      encodesCreativeWork: { "@id": episodeId }
    });
  }

  return [
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: episode.title,
      isPartOf: { "@id": new URL("/#website", site).href },
      mainEntity: { "@id": episodeId },
      breadcrumb: { "@id": breadcrumbId }
    },
    {
      "@type": "PodcastEpisode",
      "@id": episodeId,
      url,
      name: episode.title,
      description,
      episodeNumber: episode.number,
      datePublished,
      duration,
      image: video?.thumbnailUrl ?? new URL(showCover.src, site).href,
      inLanguage: "en",
      partOfSeries: podcastReference(site),
      mainEntityOfPage: { "@id": url },
      creator: people.map((person) => ({ "@id": person["@id"] })),
      contributor: guests.length ? guests : undefined,
      sameAs: [episode.apple, episode.spotify],
      associatedMedia: media.length ? media.map((item) => ({ "@id": item["@id"] })) : undefined
    },
    ...people,
    ...media,
    {
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: episodeBreadcrumbs(episode.number).map((breadcrumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: breadcrumb.name,
        item: new URL(breadcrumb.path, site).href
      }))
    }
  ];
}
