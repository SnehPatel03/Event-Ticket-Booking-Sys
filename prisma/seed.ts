import bcrypt from "bcryptjs";

import { validateAdminEnv } from "../src/config/env.js";
import { getDb } from "../src/db/client.js";

const env = validateAdminEnv(process.env);

await getDb().user.upsert({
  where: { email: env.ADMIN_EMAIL },
  update: {
    passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    role: "admin",
  },
  create: {
    email: env.ADMIN_EMAIL,
    passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    role: "admin",
  },
});

await getDb().$disconnect();
