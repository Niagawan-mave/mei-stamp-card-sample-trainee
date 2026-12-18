// Starts the server: the real clock, in-memory repositories filled with the sample data, and the port.

import { createApp } from "./app.js";
import { createClock } from "./clock.js";
import { seedRepositories } from "./data/seed.js";
import { createMemoryRepositories } from "./repositories/index.js";

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";

const repositories = createMemoryRepositories();
await seedRepositories(repositories);

createApp({ repositories, clock: createClock() }).listen(PORT, HOST, () => {
  console.log(`Mei's stamp card: http://localhost:${PORT}`);
});
