import express from "express";
import crypto from "crypto";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import { PrismaClient } from "@prisma/client";
import { getWeatherForCity } from "./lib/weatherService";
import { initializeCronJobs } from "./lib/cronJobs";
import { logger } from "./lib/logger";
import { asyncHandler, errorHandler, requestLogger } from "./lib/httpLogging";

dotenv.config();

// Log crashes as structured errors, then exit so the container restarts
process.on("uncaughtException", (err) => {
    logger.fatal({ err }, "Uncaught exception");
    process.exit(1);
});
process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled promise rejection");
    process.exit(1);
});

const app = express();
const port = Number(process.env.PORT) || 3001;
const prisma = new PrismaClient();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Normalizes an optional email from a request body.
// Returns undefined when the field is absent, null when cleared, or the normalized email.
// Throws on an invalid address.
function normalizeEmail(raw: unknown): string | null | undefined {
    if (raw === undefined) return undefined;
    if (raw === null) return null;
    if (typeof raw !== "string") throw new Error("Invalid email");
    const email = raw.trim().toLowerCase();
    if (!email) return null;
    if (!EMAIL_RE.test(email)) throw new Error("Invalid email");
    return email;
}

function gravatarUrl(email: string | null): string | null {
    if (!email) return null;
    const hash = crypto.createHash("sha256").update(email).digest("hex");
    return `https://secure.gravatar.com/avatar/${hash}?s=200&d=404`;
}

app.use(requestLogger);

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:8100",
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Better Auth handler
app.use("/api/auth", toNodeHandler(auth));

// Healthcheck endpoint
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Helper function to get authenticated user
async function getAuthenticatedUser(req: express.Request) {
    const session = await auth.api.getSession({ headers: req.headers as unknown as Headers });
    return session?.user || null;
}

// GET /api/friends - Get all friends for authenticated user
app.get("/api/friends", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const friends = await prisma.friend.findMany({
        where: { userId: user.id },
        orderBy: { order_index: "asc" }
    });

    res.json(friends);
}));

// POST /api/friends - Create a new friend
app.post("/api/friends", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const { name, city, timezone_id, country_code } = req.body;

    if (!name || !city || !timezone_id || !country_code) {
        return res.status(400).json({ error: "Missing required fields: name, city, timezone_id, country_code" });
    }

    let email: string | null | undefined;
    try {
        email = normalizeEmail(req.body.email);
    } catch {
        return res.status(400).json({ error: "Invalid email address" });
    }

    // Get the highest order_index for this user
    const lastFriend = await prisma.friend.findFirst({
        where: { userId: user.id },
        orderBy: { order_index: "desc" }
    });

    const order_index = lastFriend ? lastFriend.order_index + 1 : 0;

    const friend = await prisma.friend.create({
        data: {
            userId: user.id,
            name,
            city,
            timezone_id,
            country_code,
            email: email ?? null,
            avatar_url: gravatarUrl(email ?? null),
            order_index
        }
    });

    res.status(201).json(friend);
}));

// PUT /api/friends/:id - Update a friend
app.put("/api/friends/:id", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const { name, city, timezone_id, country_code } = req.body;

    let email: string | null | undefined;
    try {
        email = normalizeEmail(req.body.email);
    } catch {
        return res.status(400).json({ error: "Invalid email address" });
    }

    // Verify the friend belongs to this user
    const existingFriend = await prisma.friend.findFirst({
        where: { id, userId: user.id }
    });

    if (!existingFriend) {
        return res.status(404).json({ error: "Friend not found" });
    }

    const friend = await prisma.friend.update({
        where: { id },
        data: {
            name: name ?? existingFriend.name,
            city: city ?? existingFriend.city,
            timezone_id: timezone_id ?? existingFriend.timezone_id,
            country_code: country_code ?? existingFriend.country_code,
            ...(email !== undefined && { email, avatar_url: gravatarUrl(email) })
        }
    });

    res.json(friend);
}));

// PATCH /api/friends/reorder - Reorder friends
app.patch("/api/friends/reorder", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const updates: Array<{ id: string; order_index: number }> = req.body;

    if (!Array.isArray(updates)) {
        return res.status(400).json({ error: "Request body must be an array of { id, order_index }" });
    }

    // Verify all friends belong to this user and update them
    await prisma.$transaction(
        updates.map(({ id, order_index }) =>
            prisma.friend.updateMany({
                where: { id, userId: user.id },
                data: { order_index }
            })
        )
    );

    res.json({ success: true });
}));

// DELETE /api/friends/:id - Delete a friend
app.delete("/api/friends/:id", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;

    // Verify the friend belongs to this user
    const existingFriend = await prisma.friend.findFirst({
        where: { id, userId: user.id }
    });

    if (!existingFriend) {
        return res.status(404).json({ error: "Friend not found" });
    }

    await prisma.friend.delete({ where: { id } });

    res.status(204).send();
}));

// GET /api/user/location - Get user's location
app.get("/api/user/location", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const userData = await prisma.user.findUnique({
        where: { id: user.id },
        select: { city: true, timezone_id: true, country_code: true }
    });

    res.json({
        city: userData?.city || null,
        timezone_id: userData?.timezone_id || null,
        country_code: userData?.country_code || null
    });
}));

// PUT /api/user/location - Update user's location
app.put("/api/user/location", asyncHandler(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const { city, timezone_id, country_code } = req.body;

    // Validate: either all fields or all null
    const hasAllFields = city && timezone_id && country_code;
    const hasNoFields = !city && !timezone_id && !country_code;

    if (!hasAllFields && !hasNoFields) {
        return res.status(400).json({
            error: "Must provide all location fields or none to clear"
        });
    }

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            city: city || null,
            timezone_id: timezone_id || null,
            country_code: country_code || null
        },
        select: { city: true, timezone_id: true, country_code: true }
    });

    res.json(updatedUser);
}));

// GET /api/weather/:city - Get weather for a city (public endpoint)
app.get("/api/weather/:city", asyncHandler(async (req, res) => {
    const { city } = req.params;

    if (!city) {
        return res.status(400).json({ error: "City parameter is required" });
    }

    try {
        const weatherData = await getWeatherForCity(city);

        if (!weatherData) {
            return res.status(404).json({ error: "Weather data not found for city" });
        }

        res.json(weatherData);
    } catch (error) {
        req.log.error({ err: error, city }, "Error fetching weather");
        res.status(500).json({ error: "Internal server error" });
    }
}));

// Example protected route
app.get("/api/protected", asyncHandler(async (req, res) => {
    const session = await auth.api.getSession({ headers: req.headers as unknown as Headers });
    if (!session) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    res.json({ message: "Hello from protected route!", user: session.user });
}));

// Must stay after all routes
app.use(errorHandler);

// Initialize cron jobs
initializeCronJobs();

app.listen(port, '0.0.0.0', () => {
    logger.info({ port }, "Server started");
});
