import { NextResponse } from "next/server";
import { parseCsv, toActivityInserts, validateActivities } from "@/lib/activities";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Sube un archivo CSV." }, { status: 400 });
  }

  const text = await file.text();
  const rows = parseCsv(text);
  const result = validateActivities(rows);
  const shouldSave = formData.get("save") !== "false";

  if (!result.valid) {
    return NextResponse.json({
      ...result,
      saved: false,
      summary: buildSummary(rows.length, result.errors.map((error) => error.row), 0),
    });
  }

  if (!shouldSave) {
    return NextResponse.json({
      ...result,
      saved: false,
      supabaseConfigured: isSupabaseConfigured(),
      summary: buildSummary(rows.length, [], rows.length),
    });
  }

  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      ...result,
      saved: false,
      supabaseConfigured: false,
      message: "La plantilla es valida. Falta configurar las variables de Supabase para guardar.",
      summary: buildSummary(rows.length, [], rows.length),
    });
  }

  const month = rows[0]?.mes ?? "";
  const { data: upload, error: uploadError } = await supabase
    .from("monthly_uploads")
    .insert({
      month,
      source_filename: file.name,
      status: "imported",
    })
    .select("id")
    .single();

  if (uploadError || !upload) {
    return NextResponse.json(
      {
        saved: false,
        error: "No se pudo crear la carga mensual en Supabase.",
        detail: uploadError?.message,
      },
      { status: 500 },
    );
  }

  const inserts = toActivityInserts(rows).map((activity) => ({
    ...activity,
    monthly_upload_id: upload.id,
  }));

  const { error: activitiesError } = await supabase.from("activities").insert(inserts);

  if (activitiesError) {
    return NextResponse.json(
      {
        saved: false,
        error: "No se pudieron guardar las actividades en Supabase.",
        detail: activitiesError.message,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ...result,
    saved: true,
    uploadId: upload.id,
    summary: buildSummary(rows.length, [], rows.length),
  });
}

function buildSummary(receivedRows: number, blockedRows: number[], acceptedRows: number) {
  return {
    receivedRows,
    acceptedRows,
    blockedRows: new Set(blockedRows).size,
  };
}
