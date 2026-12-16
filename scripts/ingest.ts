/**
 * Runs one collection run from the command line:
 *   npm run ingest            # uses .env.local / environment
 *   npm run ingest -- --max 3 # limit new articles for this run
 */
import { runIngest } from "../src/lib/news/ingest/pipeline";

const maxIndex = process.argv.indexOf("--max");
const maxArticles = maxIndex > -1 ? Number(process.argv[maxIndex + 1]) : undefined;

runIngest({ maxArticles, log: (m) => console.log(m) })
  .then((run) => {
    if (run.errors.length) console.error(`Errors:\n- ${run.errors.join("\n- ")}`);
    process.exit(run.errors.length && run.created === 0 && run.merged === 0 ? 1 : 0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
