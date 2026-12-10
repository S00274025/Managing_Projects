import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import jwt, { JwtPayload } from "jsonwebtoken";

import app from "../src/app";
import { User } from "../src/models/User";

const testUri = process.env.MONGODB_TEST_URI;

if (!testUri) {
  throw new Error("MONGODB_TEST_URI is not defined in .env");
}

const email = `auth-${Date.now()}@example.com`;
const password = "Password123";

describe("Auth API integration tests", () => {
  beforeAll(async () => {
    await mongoose.connect(testUri);
  });

  afterAll(async () => {
    await User.deleteMany({ email });
    await mongoose.disconnect();
  });

  it("should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Auth Test", email, password });

    expect(response.status).toBe(201);
    expect(response.body.user.password).toBeUndefined();
  });

  it("should return 409 for an email that already exists", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Auth Test", email, password });

    expect(response.status).toBe(409);
  });

  it("should store the password as a bcrypt hash", async () => {
    const user = await User.findOne({ email }).select("+password");

    expect(user?.password).not.toBe(password);
    expect(user?.password.startsWith("$2")).toBe(true);
  });

  it("should log in and return a token that expires", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    expect(response.status).toBe(200);
    const payload = jwt.decode(response.body.token) as JwtPayload;
    expect(payload.exp).toBeGreaterThan(payload.iat ?? 0);
  });

  it("should reject a wrong password with 401", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "WrongPassword" });

    expect(response.status).toBe(401);
  });

  it("should let /me through with a valid token", async () => {
    const login = await request(app).post("/api/auth/login").send({ email, password });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.email).toBe(email);
  });
});
