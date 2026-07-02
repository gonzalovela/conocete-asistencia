import Link from "next/link";
import { activityColumns, contactColumns } from "@/lib/template";

function ColumnTable({
  title,
  rows,
}: {
  title: string;
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="panel">
      <h2 className="section-title">{title}</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#d8d8cf] text-[#607067]">
              <th className="py-3 pr-4">Columna</th>
              <th className="py-3 pr-4">Ejemplo</th>
              <th className="py-3 pr-4">Uso</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([column, example, usage]) => (
              <tr className="border-b border-[#ecece6]" key={column}>
                <td className="py-3 pr-4 font-mono text-xs">{column}</td>
                <td className="py-3 pr-4">{example}</td>
                <td className="py-3 pr-4 text-[#5f6b63]">{usage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TemplatePage() {
  return (
    <main className="min-h-screen bg-[#f7f7f4] px-5 py-8 text-[#1f2a24] lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#58715f]">
              Plantilla mensual
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Formato recomendado</h1>
            <p className="section-copy">
              A partir del archivo de julio, la recomendacion es dejar de usar
              pestanas como estructura de datos y pasar a una fila por actividad
              programada. El nombre de la pestana queda como `nombre_sintesis`.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a className="button-primary" href="/api/template/monthly">
              Descargar Excel
            </a>
            <Link className="button-secondary" href="/">
              Dashboard
            </Link>
          </div>
        </div>

        <ColumnTable title="Hoja Actividades" rows={activityColumns} />
        <ColumnTable title="Hoja SedesContactos" rows={contactColumns} />

        <div className="panel">
          <h2 className="section-title">Reglas de validacion</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="traffic">Bloquea filas sin ciudad, sede, titulo, fecha, hora_fin o secretario_email.</div>
            <div className="traffic">Acepta multiples fechas para el mismo titulo y sede como actividades independientes.</div>
            <div className="traffic">Permite marcar cancelada desde dashboard o desde el bot.</div>
          </div>
        </div>
      </div>
    </main>
  );
}
