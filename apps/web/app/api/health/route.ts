import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Healthcheck de la app web (SDD §11 Fase 0 DoD). */
export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "web",
    version: "0.1.0",
    time: new Date().toISOString(),
  });
}
