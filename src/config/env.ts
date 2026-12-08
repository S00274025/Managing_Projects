
import dotenv from "dotenv";
import { SignOptions } from "jsonwebtoken";

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

const mongodbUri = process.env.MONGODB_URI;

if (!mongodbUri) {
  throw new Error("MONGODB_URI is not defined in .env");
}

const MONGODB_URI: string = mongodbUri;

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET is not defined in .env");
}

const JWT_SECRET: string = jwtSecret;

const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];


const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:4200";

export { PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL };
