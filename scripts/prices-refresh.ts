import { container } from "../src/composition/container";

/** `pnpm prices:refresh`: runs the same use case as the daily Inngest job, by hand. */
container
  .refreshPrices()
  .then((summary) => {
    console.log(JSON.stringify(summary, null, 2));
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Price refresh failed.");
    process.exit(1);
  });
