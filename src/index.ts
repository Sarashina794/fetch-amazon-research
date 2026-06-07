import cron from "node-cron";
import { trackAmazonSearchRank } from "./services/track-amazon-search-rank.service.ts";

const CRON_EXPRESSION = "0 12 * * *";
const TIMEZONE = "Asia/Tokyo";

type CliOptions = {
  readonly runNow: boolean;
  readonly exitAfterRun: boolean;
};

const parseArgs = (argv: readonly string[]): CliOptions => ({
  runNow: argv.includes("--run-now"),
  exitAfterRun: argv.includes("--exit-after-run"),
});

const logInfo = (message: string, detail?: unknown): void => {
  console.log(
    JSON.stringify({
      level: "info",
      message,
      detail,
      timestamp: new Date().toISOString(),
    }),
  );
};

const logError = (message: string, error: unknown): void => {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(
    JSON.stringify({
      level: "error",
      message,
      error: { name: err.name, message: err.message, stack: err.stack },
      timestamp: new Date().toISOString(),
    }),
  );
};

const runOnce = async (): Promise<void> => {
  logInfo("trackAmazonSearchRank start");
  try {
    await trackAmazonSearchRank();
    logInfo("trackAmazonSearchRank done");
  } catch (e) {
    logError("trackAmazonSearchRank failed", e);
    throw e;
  }
};

const main = async (): Promise<void> => {
  const options = parseArgs(process.argv.slice(2));

  if (options.runNow) {
    try {
      await runOnce();
      if (options.exitAfterRun) {
        process.exit(0);
      }
    } catch {
      if (options.exitAfterRun) {
        process.exit(1);
      }
    }
  }

  cron.schedule(
    CRON_EXPRESSION,
    () => {
      void runOnce();
    },
    { timezone: TIMEZONE },
  );

  logInfo("scheduler started", {
    cron: CRON_EXPRESSION,
    timezone: TIMEZONE,
  });
};

main().catch((e) => {
  logError("bootstrap failed", e);
  process.exit(1);
});
