import { beforeEach, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/unsubscribe/route";
import { prisma } from "@/lib/db";
import { unsubscribeToken } from "@/lib/unsubscribe";

const post = (token: string) =>
  POST(
    new NextRequest(`https://radar.example/api/unsubscribe?token=${token}`, {
      method: "POST",
      body: "List-Unsubscribe=One-Click",
    }),
  );
const emailsOn = async () =>
  (await prisma.user.findMany({ orderBy: { id: "asc" } })).map((u) => u.notificationsEnabled);

beforeEach(async () => {
  await prisma.user.deleteMany();
  for (const id of ["ada", "bo"]) await prisma.user.create({ data: { id, spotifyId: id } });
});

it("turns emails off for the user in the link, without a session", async () => {
  const res = await post(unsubscribeToken("ada"));
  expect(res.status).toBe(303);
  expect(res.headers.get("location")).toBe("/unsubscribe?done=1");
  expect(await emailsOn()).toEqual([false, true]);
});

it("refuses a token that was changed", async () => {
  const signature = unsubscribeToken("ada").split(".")[1];
  for (const token of ["", "bo", `bo.${signature}`, `ada.${signature.slice(0, -4)}`, "ada."]) {
    expect((await post(token)).status).toBe(400);
  }
  expect(await emailsOn()).toEqual([true, true]);
});

it("accepts the link of a deleted account", async () => {
  await prisma.user.delete({ where: { id: "ada" } });
  expect((await post(unsubscribeToken("ada"))).status).toBe(303);
});
