import "dotenv/config";
import { prismaPostgres, defaultClientConfig } from "@prisma/ppg";

export const ppg = prismaPostgres(
  defaultClientConfig(process.env.DATABASE_URL!)
);