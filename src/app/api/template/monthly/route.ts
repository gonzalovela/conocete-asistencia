import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import {
  activityColumns,
  activityExampleRows,
  contactColumns,
  contactExampleRows,
} from "@/lib/template";

export async function GET() {
  const workbook = XLSX.utils.book_new();

  const activityHeaders = activityColumns.map(([column]) => column);
  const contactHeaders = contactColumns.map(([column]) => column);

  const activitySheet = XLSX.utils.json_to_sheet(activityExampleRows, {
    header: activityHeaders,
  });
  const contactSheet = XLSX.utils.json_to_sheet(contactExampleRows, {
    header: contactHeaders,
  });
  const instructionsSheet = XLSX.utils.aoa_to_sheet([
    ["Plantilla mensual Conocete Peru"],
    [],
    ["Uso"],
    ["1. Completa una fila por actividad concreta."],
    ["2. Si una sede tiene dos fechas del mismo evento, usa dos filas."],
    ["3. nombre_sintesis viene del nombre corto de la pestana, por ejemplo FORTALEZA."],
    ["4. hora_fin es obligatoria porque el bot escribe 30 minutos despues."],
    ["5. tipo_actividad solo acepta evento, clase gratis u otro."],
  ]);

  activitySheet["!cols"] = activityHeaders.map((header) => ({ wch: Math.max(header.length + 4, 18) }));
  contactSheet["!cols"] = contactHeaders.map((header) => ({ wch: Math.max(header.length + 4, 18) }));
  instructionsSheet["!cols"] = [{ wch: 64 }];

  XLSX.utils.book_append_sheet(workbook, activitySheet, "Actividades");
  XLSX.utils.book_append_sheet(workbook, contactSheet, "SedesContactos");
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, "Instrucciones");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Disposition": 'attachment; filename="plantilla-conocete-peru.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
