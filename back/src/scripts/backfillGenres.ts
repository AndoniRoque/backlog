import { prisma } from "../prisma";
import { fetchGameGenres } from "../services/igdb.service";

const delay = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function backfillGenres() {
  const games = await prisma.game.findMany({
    where: {
      igdbId: { not: null },
      genres: { isEmpty: true },
    },
    select: { id: true, igdbId: true },
    orderBy: { title: "asc" },
  });

  let updated = 0;
  let empty = 0;
  let failed = 0;

  console.log(`Backfilling genres for ${games.length} games.`);

  for (const [index, game] of games.entries()) {
    if (game.igdbId === null) continue;

    try {
      const genres = await fetchGameGenres(game.igdbId);
      if (genres === null) {
        throw new Error(`IGDB game ${game.igdbId} was not found`);
      }

      await prisma.game.update({
        where: { id: game.id },
        data: { genres },
      });

      if (genres.length) {
        updated += 1;
      } else {
        empty += 1;
      }
    } catch (error) {
      failed += 1;
      console.error(`Failed to backfill IGDB game ${game.igdbId}:`, error);
    }

    if (index < games.length - 1) await delay(300);
  }

  console.log(
    `Backfill finished. Updated: ${updated}; no genres found: ${empty}; failed: ${failed}.`,
  );

  if (failed > 0) process.exitCode = 1;
}

backfillGenres()
  .catch((error: unknown) => {
    console.error("Genre backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
