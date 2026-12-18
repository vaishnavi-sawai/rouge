import { NextResponse } from "next/server";
import type { HealthResponse } from "@rouge/shared-types";

export async function GET() {
  const body: HealthResponse = {
    status: "ok",
    service: "web",
  };

  return NextResponse.json(body);
}
