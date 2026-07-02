export default function UploadPage() {
  return (
    <main className="min-h-screen bg-[#f7f7f4] px-5 py-8 text-[#1f2a24] lg:px-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#58715f]">
              Carga mensual
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Subir actividades</h1>
            <p className="section-copy">
              La primera version valida CSV exportado desde Google Sheets. La
              API queda preparada para extenderse a XLSX en cuanto instalemos
              dependencias de parsing.
            </p>
          </div>
          <a className="button-secondary" href="/template">
            Ver plantilla
          </a>
        </div>

        <form className="panel space-y-5" action="/api/import/activities" method="post" encType="multipart/form-data">
          <label className="block">
            <span className="text-sm font-semibold">Archivo CSV</span>
            <input
              className="mt-2 block w-full rounded-md border border-[#cdd4cc] bg-white p-3 text-sm"
              name="file"
              required
              type="file"
              accept=".csv,text/csv"
            />
          </label>
          <button className="button-primary" type="submit">
            Validar y guardar
          </button>
        </form>

        <div className="panel">
          <h2 className="section-title">Despues de validar</h2>
          <p className="section-copy">
            El importador devuelve errores especificos por fila. Cuando Supabase
            este conectado, las filas validas se guardaran como actividades del
            mes y quedaran listas para el seguimiento por Google Chat.
          </p>
        </div>
      </div>
    </main>
  );
}
