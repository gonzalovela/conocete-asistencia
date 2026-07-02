import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      connected: false,
      summary: null,
      message: "Supabase no esta configurado.",
    });
  }

  const { data, error } = await supabase
    .from("dashboard_monthly_summary")
    .select("*")
    .limit(12);

  if (error) {
    return NextResponse.json(
      {
        connected: true,
        error: error.message,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    connected: true,
    summary: data,
  });
}
