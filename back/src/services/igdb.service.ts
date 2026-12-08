import { igdbGames } from "../lib/igdbClient";

const BASE_URL = process.env.BASE_URL!;
const ARTWORK_URL = process.env.ARTWORK_URL!;

async function fetchArtworks(ids: number[]) {
  if (!ids.length) return [];
  const unique = Array.from(new Set(ids));

  const query = `fields id, url, image_id; where id = (${unique.join(",")}); limit ${unique.length};`;
  const data = await igdbGames(ARTWORK_URL, query);
  return data ?? [];
}

function igdbImageUrl(imageId: string, size: string = "t_cover_big") {
  return `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg`;
}

function relationNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null || !("name" in item)) {
      return [];
    }

    return typeof item.name === "string" ? [item.name] : [];
  });
}

function extractGenres(game: { genres?: unknown; themes?: unknown }): string[] {
  const aliases: Record<string, string> = {
    "role-playing (rpg)": "RPG",
    "platform": "Platformer",
    "simulator": "Simulation",
    "sport": "Sports",
  };
  const relevantThemes = relationNames(game.themes).filter((theme) =>
    ["action", "horror", "survival"].includes(theme.toLowerCase()),
  );
  const names = [...relationNames(game.genres), ...relevantThemes]
    .map((name) => {
      const label = name.trim().replace(/\s+/g, " ");
      return aliases[label.toLowerCase()] ?? label;
    })
    .filter(Boolean);

  return Array.from(
    new Map(names.map((name) => [name.toLowerCase(), name])).values(),
  );
}

async function fetchDevelopers(involvedCompaniesIds: number[]) {
  if (!involvedCompaniesIds.length) return [];
  const unique = Array.from(new Set(involvedCompaniesIds)).slice(0, 500);

  const query = `fields developer, company.name; where id = (${unique.join(",")}); limit ${unique.length};`;
  const data = await igdbGames(process.env.INVOLVED_COMPANIES_URL!, query);
  return data ?? [];
}

export async function searchGames(name: string) {
  const safe = name.replace(/"/g, '\\"');

  // const query = `search "${safe}"; fields id, name, artworks, first_release_date, cover.image_id, summary, involved_companies; limit 20;`;
  const query = `search "${safe}"; fields id, name, first_release_date; limit 20; `;

  const games = await igdbGames(BASE_URL, query);

  // const allArtworkIds: number[] = [];

  // const allInvolvedCompaniesIds: number[] = [];

  // for (const game of games) {
  //   if (Array.isArray(game.artworks)) allArtworkIds.push(...game.artworks);
  //   if (Array.isArray(game.involved_companies))
  //     allInvolvedCompaniesIds.push(...game.involved_companies);
  // }

  // const [artworks, involvedCompanies] = await Promise.all([
  //   fetchArtworks(allArtworkIds),
  //   fetchDevelopers(allInvolvedCompaniesIds),
  // ]);

  // const artworkById = new Map<number, any>();
  // for (const artwork of artworks) artworkById.set(artwork.id, artwork);

  // const involvedById = new Map<number, any>();
  // for (const row of involvedCompanies) involvedById.set(row.id, row);

  return games.map((game: any) => {
    const releaseYear =
      typeof game.first_release_date === "number"
        ? new Date(game.first_release_date * 1000).getFullYear()
        : null;

    // const coverUrl = game.cover?.image_id
    //   ? igdbImageUrl(game.cover.image_id, "t_cover_big")
    //   : null;

    // const artworksIds: number[] = Array.isArray(game.artworks)
    //   ? game.artworks
    //   : [];

    // const artworksUrls = artworksIds
    //   .map((id) => artworkById.get(id))
    //   .filter(Boolean)
    //   .map((a) => (a.image_id ? igdbImageUrl(a.image_id, "t_1080p") : null))
    //   .filter((u): u is string => Boolean(u));

    // const heroUrl = artworksUrls[0] ?? null;

    // const involvedIds: number[] = Array.isArray(game.involved_companies)
    //   ? game.involved_companies
    //   : [];

    // const involvedResolved = involvedIds
    //   .map((id) => involvedById.get(id))
    //   .filter(Boolean)
    //   .map((row) => ({
    //     companyId: row.company?.id ?? null,
    //     companyName: row.company?.name ?? "Unknown",
    //     developer: !!row.developer,
    //   }));

    // const developers = Array.from(
    //   new Set(
    //     involvedResolved.filter((x) => x.developer).map((x) => x.companyName),
    //   ),
    // );

    // return {
    //   igdbId: game.id,
    //   title: game.name,
    //   summary: game.summary,
    //   releaseYear,
    //   coverUrl,
    //   artworksUrls,
    //   heroUrl,
    //   developers,
    // };

    return {
      igdbId: game.id,
      title: game.name,
      releaseYear,
    };
  });
}

export async function searchGameInfo(igdbId: number) {
  const query = `fields id, name, artworks, first_release_date, cover.image_id, summary, involved_companies, genres.name, themes.name; where id = ${igdbId}; limit 1;`;
  // const query = `search "${safe}"; fields id, name, first_release_date; limit 20; `;

  const result = await igdbGames(BASE_URL, query);
  const game = result?.[0];
  if (!game) return null;

  const artworkIds: number[] = Array.isArray(game.artworks)
    ? game.artworks
    : [];
  const involvedIds: number[] = Array.isArray(game.involved_companies)
    ? game.involved_companies
    : [];

  const [artworks, involvedCompanies] = await Promise.all([
    fetchArtworks(artworkIds),
    fetchDevelopers(involvedIds),
  ]);

  const artworkById = new Map<number, any>();
  for (const artwork of artworks) artworkById.set(artwork.id, artwork);

  const involvedById = new Map<number, any>();
  for (const row of involvedCompanies) involvedById.set(row.id, row);

  const releaseYear =
    typeof game.first_release_date === "number"
      ? new Date(game.first_release_date * 1000).getUTCFullYear()
      : null;

  const coverUrl = game.cover?.image_id
    ? igdbImageUrl(game.cover.image_id, "t_cover_big")
    : null;

  const artworksUrls: string[] = artworkIds
    .map((id) => artworkById.get(id))
    .filter(Boolean)
    .map((a) => (a.image_id ? igdbImageUrl(a.image_id, "t_1080p") : null))
    .filter((u): u is string => Boolean(u));

  const heroUrl = artworksUrls[0] ?? null;

  const developers = Array.from(
    new Set(
      involvedIds
        .map((id) => involvedById.get(id))
        .filter(Boolean)
        .filter((row) => !!row.developer)
        .map((row) => row.company?.name ?? "Unknown"),
    ),
  );

  return {
    igdbId: game.id,
    title: game.name,
    summary: game.summary ?? null,
    releaseYear,
    coverUrl,
    heroUrl,
    developers,
    genres: extractGenres(game),
  };
}

export async function fetchGameGenres(igdbId: number): Promise<string[] | null> {
  const query = `fields id, genres.name, themes.name; where id = ${igdbId}; limit 1;`;
  const result = await igdbGames(BASE_URL, query);
  const game = result?.[0];
  return game ? extractGenres(game) : null;
}
