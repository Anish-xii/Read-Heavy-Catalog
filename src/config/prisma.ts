import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "../../prisma/contract.d.js";
import contractJson from "../../prisma/contract.json" with { type: "json" };
import { env } from "./env.js";

const contract = contractJson as unknown as Contract;

const globalForDb = globalThis as unknown as {
  db?: ReturnType<typeof postgres<Contract>>;
};

export const db =
  globalForDb.db ??
  postgres<Contract>({
    contract,
    url: env.DATABASE_URL,
  });

if (env.NODE_ENV !== "production") {
  globalForDb.db = db;
}