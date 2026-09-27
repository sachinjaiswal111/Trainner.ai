import { z } from "zod";

// E.164: +<country><number>, no spaces (schema.js users.phone convention).
export const E164_REGEX = /^\+[1-9]\d{6,14}$/;
export const phoneSchema = z.string().trim().regex(E164_REGEX, "Phone must be in E.164 format, e.g. +919876543210");
