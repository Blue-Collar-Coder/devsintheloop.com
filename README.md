# Devs in the Loop

A weekly podcast (and coping mechanism) for developers figuring out the future of software development together, hosted by Jack Herrington, Paige Niedringhaus, and TJ VanToll.

- [Website](https://devsintheloop.com)
- [YouTube](https://www.youtube.com/@DevsInTheLoop)
- [Apple Podcasts](https://podcasts.apple.com/us/podcast/id1700169000)
- [Spotify](https://open.spotify.com/show/0MFC3eW0j1U9HC5U1dUZ0Y)
- [RSS feed](https://feeds.buzzsprout.com/2226499.rss)
- [Email](mailto:devsintheloop@gmail.com)

## Local development

The website is built with Astro. Requires Node.js 22.23.4 or newer.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local server at `http://localhost:4321` |
| `npm run check` | Run Astro and TypeScript diagnostics |
| `npm run build` | Build the production site into `dist/` |
| `npm run preview` | Preview the production build locally |

`npm run check` runs Astro diagnostics and the TypeScript 7 compiler. TypeScript 7 is installed as `typescript-native` because `@astrojs/check` still requires the TypeScript 6 compiler API. Keep both dependencies until [Astro's checker supports TypeScript 7](https://github.com/withastro/roadmap/discussions/1321).

## Content and artwork

- `src/content/episodes/` contains episode metadata and show notes. Add a numbered YAML file for each new episode, continuing the existing numbering.
- `src/content/hosts/` contains host information.
- `Thumbnails/` contains episode artwork.
- `production/rebrand/` contains the current brand assets, including covers, banners, avatars, and source artwork.

## Deployment

Netlify uses the settings in `netlify.toml` to build the site from `main` for [devsintheloop.com](https://devsintheloop.com).

After each successful production deploy, the local Netlify IndexNow plugin submits newly published, updated, or removed sitemap URLs. It caches the HTML fingerprints from the last accepted submission, so unchanged pages are skipped. The initial deploy submits the full sitemap, and a failed submission is retried on the next production deploy.
