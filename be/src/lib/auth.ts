import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";
import { logger } from "./logger";

const prisma = new PrismaClient();
const log = logger.child({ module: "auth" });

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
            redirectURI: `${process.env.BETTER_AUTH_URL || "http://localhost:3001"}/api/auth/callback/google`
        },
    },
    logger: {
        log: (level, message, ...args) => {
            const err = args.find((arg) => arg instanceof Error);
            const details = args.filter((arg) => arg !== err);
            log[level]({ ...(err && { err }), ...(details.length > 0 && { details }) }, message);
        },
    },
    trustedOrigins: [
        "http://localhost:8100",
        `${process.env.FRONTEND_URL}`,
    ]
});
