import { NextRequest, NextResponse } from "next/server";
import { BASE_URL } from "@/services/config";

const accessCookie = "legacy-access";
const refreshCookie = "legacy-refresh";
const cookiePath = "/api/legacy-auth";
type Operation = "login" | "register" | "refresh" | "logout" | "profile";

const upstreamPaths: Record<Operation, string> = {
  login: "/auth/login",
  register: "/auth/register",
  refresh: "/auth/refresh",
  logout: "/auth/logout",
  profile: "/user/profile",
};

type UpstreamResponse = {
  success?: boolean;
  message?: string;
  payload?: { user?: unknown; accessToken?: string; refreshToken?: string };
};

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function cookieSettings(request: NextRequest, maxAge: number) {
  return { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax" as const, path: cookiePath, maxAge };
}

function clearCookies(response: NextResponse, request: NextRequest) {
  for (const cookie of [accessCookie, refreshCookie]) response.cookies.set(cookie, "", cookieSettings(request, 0));
}

async function forward(request: NextRequest, operation: Operation) {
  if (request.method !== "GET" && request.headers.get("origin") !== request.nextUrl.origin) {
    return reply({ success: false, message: "The request origin is invalid." }, 403);
  }

  const access = request.cookies.get(accessCookie)?.value;
  const refresh = request.cookies.get(refreshCookie)?.value;
  if (operation === "logout" && !access) {
    const response = reply({ success: true });
    clearCookies(response, request);
    return response;
  }
  if ((operation === "profile" && !access) || (operation === "refresh" && !refresh)) {
    return reply({ success: false, message: "Sign in to continue." }, 401);
  }

  try {
    const headers = new Headers({ "Content-Type": "application/json" });
    if (access && ["profile", "refresh", "logout"].includes(operation)) headers.set("Authorization", `Bearer ${access}`);
    const body = operation === "refresh" ? JSON.stringify({ refreshToken: refresh })
      : request.method === "GET" || operation === "logout" ? undefined : await request.text();
    const upstream = await fetch(new URL(upstreamPaths[operation].slice(1), BASE_URL.endsWith("/") ? BASE_URL : BASE_URL + "/"), {
      method: request.method, headers, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    const data: UpstreamResponse = await upstream.json();
    if (!upstream.ok) {
      const response = reply({ success: false, message: data.message ?? "The service could not complete the request." }, upstream.status);
      if (operation === "refresh" && [401, 403].includes(upstream.status)) clearCookies(response, request);
      return response;
    }

    if (operation === "login" || operation === "refresh") {
      const tokens = data.payload;
      if (!tokens?.accessToken || !tokens.refreshToken) {
        return reply({ success: false, message: "The service returned an incomplete session." }, 502);
      }
      const response = reply({ success: data.success, message: data.message, payload: { user: tokens.user } });
      response.cookies.set(accessCookie, tokens.accessToken, cookieSettings(request, 3600));
      response.cookies.set(refreshCookie, tokens.refreshToken, cookieSettings(request, 60 * 60 * 24 * 14));
      return response;
    }

    const response = reply(data);
    if (operation === "logout") clearCookies(response, request);
    return response;
  } catch {
    return reply({ success: false, message: "Could not reach the account service." }, 502);
  }
}

type Context = { params: Promise<{ operation: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const { operation } = await params;
  if (operation === "login" || operation === "register" || operation === "refresh" || operation === "logout") return forward(request, operation);
  return reply({ success: false, message: "Account route unavailable." }, 404);
}

export async function GET(request: NextRequest, { params }: Context) {
  if ((await params).operation === "profile") return forward(request, "profile");
  return reply({ success: false, message: "Account route unavailable." }, 404);
}

export const PUT = GET;
