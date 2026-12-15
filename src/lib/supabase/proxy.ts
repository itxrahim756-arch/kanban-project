import { NextResponse, type NextRequest } from "next/server";

export function updateSession(request: NextRequest) {
  // Auth and database requests run in the browser for this client-only board.
  // Avoid server-side Supabase calls so local development works in restricted
  // network environments; Supabase RLS remains the authorization boundary.
  return NextResponse.next({ request });
}
