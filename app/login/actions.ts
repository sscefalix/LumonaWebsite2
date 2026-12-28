"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import {
  origin,
  clientId,
  ready,
  stateName,
  cookieOptions,
  sessionName,
  demoName,
} from "./session";

export async function preview() {
  (await cookies()).set(demoName, "1", cookieOptions);
  redirect("/account");
}

export async function login() {
  if (!ready || !clientId || !origin) redirect("/login?error=config");

  const state = randomBytes(32).toString("hex");
  (await cookies()).set(stateName, state, { ...cookieOptions, maxAge: 600 });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/login/callback`,
    scope: "identify",
    response_type: "code",
    state,
  });
  redirect(`https://discord.com/oauth2/authorize?${params}`);
}

export async function logout() {
  const jar = await cookies();
  jar.delete(sessionName);
  jar.delete(demoName);
  jar.delete(stateName);
  redirect("/");
}
