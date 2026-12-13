import { app } from "./app.js";
import { validateEnv } from "./config/env.js";

const env = validateEnv(process.env);

app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
