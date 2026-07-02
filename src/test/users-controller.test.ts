import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "@/app";
import { prisma } from "@/database/prisma";

const testUserEmail = `testuser-${randomUUID()}@example.com`;

describe("UsersController", () => {
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testUserEmail } });
    await prisma.$disconnect();
  });

  it("should create a new user sucessfully", async () => {
    const respose = await request(app).post("/users").send({
      name: "Test User",
      email: testUserEmail,
      password: "passwolrd123",
    });

    expect(respose.status).toBe(201);
    expect(respose.body).toHaveProperty("id");
    expect(respose.body.name).toBe("Test User");

  });

  it("should throw an error if email with same already exists", async () => {
    const respose = await request(app).post("/users").send({
      name: "Duplicate User",
      email: testUserEmail,
      password: "passwolrd123",
    });
    expect(respose.status).toBe(400);
    expect(respose.body.message).toBe("User with same email already exists");
  });
  it("should throw a validation error if email is invalid", async() =>{
    const response = await request(app).post("/users").send({
      name: "Test User",
      email: "invalid-email",
      password: "password123"
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toBe("validation error")
  })
});
