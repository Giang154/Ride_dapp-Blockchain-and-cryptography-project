import { config } from "./config/env.js";
import { createApp } from "./app.js";

const server = createApp();

server.listen(config.port, config.host, () => console.log(`ChainRide Admin API: http://${config.host}:${config.port}`));