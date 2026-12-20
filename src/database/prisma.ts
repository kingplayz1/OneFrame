import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

function createMockModelProxy() {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "findMany") return async () => [];
        if (prop === "findUnique" || prop === "findFirst") return async () => null;
        if (prop === "count") return async () => 0;
        if (prop === "aggregate") return async () => ({ _sum: {}, _count: 0, _avg: {}, _min: {}, _max: {} });
        if (prop === "groupBy") return async () => [];
        if (prop === "create" || prop === "update" || prop === "upsert" || prop === "delete") {
          return async () => {
            throw new Error("Database not connected (mock Prisma fallback). Configure DATABASE_URL to persist changes.");
          };
        }
        if (prop === "createMany" || prop === "updateMany" || prop === "deleteMany") {
          return async () => ({ count: 0 });
        }
        return async () => null;
      },
    }
  );
}

function createMockPrisma(): PrismaClient {
  if (process.env.NODE_ENV !== "production") {
    console.info("[AI Studio] Database not connected — using mock Prisma client");
  } else {
    console.info("[AI Studio] Database not connected — using mock Prisma client");
  }
  const models = new Map<string | symbol, ReturnType<typeof createMockModelProxy>>();
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "$connect" || prop === "$disconnect") return async () => undefined;
        if (prop === "$transaction") {
          return async (arg: unknown) => {
            if (Array.isArray(arg)) return Promise.all(arg);
            if (typeof arg === "function") return arg(createMockPrisma());
            return [];
          };
        }
        if (prop === "then") return undefined;
        if (!models.has(prop)) {
          models.set(prop, createMockModelProxy());
        }
        return models.get(prop);
      },
    }
  ) as unknown as PrismaClient;
}

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);

const prisma: PrismaClient = hasDatabaseUrl
  ? (global.prisma ?? new PrismaClient())
  : createMockPrisma();

if (hasDatabaseUrl && process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

export default prisma;
