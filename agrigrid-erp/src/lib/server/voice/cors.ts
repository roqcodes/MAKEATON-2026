import { NextResponse } from "next/server";

export const mobileVoiceCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
} as const;

export function jsonWithCors(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: mobileVoiceCorsHeaders });
}

export function optionsVoice() {
  return new NextResponse(null, { status: 204, headers: mobileVoiceCorsHeaders });
}