import request from "supertest";

import { app } from "@/app";
import { prisma } from "@/database/prisma";

describe("SessionsController", () => {
  let user_id : string

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: user_id  } });
    await prisma.$disconnect();
  });


  it("should authenticate a and get access token", async () => {
    const user = await request(app).post("/users").send({
      name: "Test User",
      email: "authtestuser@example.com",
      password: "password123",
    });

    user_id = user.body.id

    const response = await request(app).post("/sessions").send({
      email: "authtestuser@example.com",
      password: "password123",
    })

    expect(response.status).toBe(200)
    expect(response.body.token).toEqual(expect.any(String))
  });
});
