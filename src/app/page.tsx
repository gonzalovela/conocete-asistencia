import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type MonthlySummary = {
  month: string;
  activities_total: number;
  activities_cancelled: number;
  activities_pending: number;
  attendees_total: number;
  enrollments_total: number;
  conversion_rate: number;
};

type ActivityMetric = {
  id: string;
  city: string;
  venue: string;
  summary_name: string;
  title: string;
  activity_type: string;
  status: string;
  attendees: number | null;
  enrollments: number | null;
  instructor_name: string | null;
  bsc_color: string;
};

const workflow = [
  "Carga mensual validada",
  "Bot escribe 30 min despues",
  "Seguimiento hasta completar",
  "Dashboard mensual y acumulado",
];

export default async function Home() {
  const data = await loadDashboardData();
  const current = data.monthly[0];
  const conversion = current ? Math.round(Number(current.conversion_rate) * 100) : 0;
  const bscSummary = buildBscSummary(data.activities);
  const criticalActivities = data.activities
    .filter((activity) => activity.bsc_color === "rojo_critico" || activity.bsc_color === "rojo")
    .slice(0, 4);

  const kpis = [
    {
      label: "Asistencia mensual",
      value: formatNumber(current?.attendees_total ?? 0),
      detail: current ? `Mes ${current.month}` : "Esperando carga de actividades",
    },
    {
      label: "Inscritos a Conócete a ti mismo",
      value: formatNumber(current?.enrollments_total ?? 0),
      detail: `Conversion ${conversion}% / objetivo 50%`,
    },
    {
      label: "Actividades pendientes",
      value: formatNumber(current?.activities_pending ?? 0),
      detail: "Seguimiento por Google Chat",
    },
    {
      label: "Actividades cargadas",
      value: formatNumber(current?.activities_total ?? 0),
      detail: `${formatNumber(current?.activities_cancelled ?? 0)} canceladas`,
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f7f4] text-[#1f2a24]">
      <section className="border-b border-[#d8d8cf] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-8 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#58715f]">
                Conocete Peru
              </p>
              <h1 className="mt-2 max-w-4xl text-4xl font-semibold leading-tight text-[#17211b] md:text-5xl">
                Control mensual de asistencia e inscritos por sede
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-[#526057]">
                Dashboard operativo para cargar actividades, pedir reportes por
                Google Chat y visualizar resultados nacionales por ciudad, sede,
                evento e instructor.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a className="button-primary" href="/upload">
                Cargar mes
              </a>
              <a className="button-secondary" href="/template">
                Ver plantilla
              </a>
            </div>
          </div>

          {!data.connected ? (
            <div className="traffic traffic-yellow">
              Supabase no esta configurado. Completa `.env.local` para ver datos reales.
            </div>
          ) : null}

          <div className="grid gap-3 md:grid-cols-4">
            {kpis.map((item) => (
              <div className="panel" key={item.label}>
                <p className="text-sm text-[#66746a]">{item.label}</p>
                <p className="mt-3 text-3xl font-semibold">{item.value}</p>
                <p className="mt-2 text-sm text-[#69756d]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-6 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <div className="panel">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="section-title">Embudo operativo</h2>
              <p className="section-copy">
                El MVP registra solo cifras reportadas: asistentes, inscritos,
                instructor y cancelaciones.
              </p>
            </div>
            <span className="badge">MVP</span>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-4">
            {workflow.map((step, index) => (
              <div className="rounded-md border border-[#d7d8d0] bg-[#fbfbf8] p-4" key={step}>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#dfe9e2] text-sm font-semibold text-[#31513a]">
                  {index + 1}
                </span>
                <p className="mt-4 text-sm font-medium">{step}</p>
              </div>
            ))}
          </div>
        </div>

        <BscPanel summary={bscSummary} criticalActivities={criticalActivities} />

        <RankingPanel title="Ranking por sede" rows={data.venueRankings} />
        <RankingPanel title="Ranking por ciudad" rows={data.cityRankings} />

        <div className="panel lg:col-span-2">
          <h2 className="section-title">Resumen mensual</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#d8d8cf] text-[#607067]">
                  <th className="py-3 pr-4">Mes</th>
                  <th className="py-3 pr-4">Actividades</th>
                  <th className="py-3 pr-4">Pendientes</th>
                  <th className="py-3 pr-4">Canceladas</th>
                  <th className="py-3 pr-4">Asistentes</th>
                  <th className="py-3 pr-4">Inscritos</th>
                  <th className="py-3 pr-4">Conversion</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.length ? (
                  data.monthly.map((row) => (
                    <tr className="border-b border-[#ecece6]" key={row.month}>
                      <td className="py-3 pr-4 font-medium">{row.month}</td>
                      <td className="py-3 pr-4">{formatNumber(row.activities_total)}</td>
                      <td className="py-3 pr-4">{formatNumber(row.activities_pending)}</td>
                      <td className="py-3 pr-4">{formatNumber(row.activities_cancelled)}</td>
                      <td className="py-3 pr-4">{formatNumber(row.attendees_total)}</td>
                      <td className="py-3 pr-4">{formatNumber(row.enrollments_total)}</td>
                      <td className="py-3 pr-4">{Math.round(Number(row.conversion_rate) * 100)}%</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-6 text-[#6b756e]" colSpan={7}>
                      Aun no hay actividades cargadas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel lg:col-span-2">
          <h2 className="section-title">Actividades recientes</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {data.activities.slice(0, 6).map((activity) => (
              <div className="rounded-md border border-[#d7d8d0] p-4" key={activity.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{activity.summary_name}</p>
                    <p className="mt-1 text-sm text-[#5f6b63]">{activity.city} - {activity.venue}</p>
                  </div>
                  <span className={`status-dot status-${activity.bsc_color}`} />
                </div>
                <p className="mt-4 text-sm">{activity.title}</p>
                <p className="mt-3 text-xs uppercase tracking-[0.12em] text-[#6a756d]">
                  {activity.status}
                </p>
              </div>
            ))}
            {!data.activities.length ? (
              <p className="text-sm text-[#6b756e]">Aun no hay actividades cargadas.</p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}

function BscPanel({
  summary,
  criticalActivities,
}: {
  summary: ReturnType<typeof buildBscSummary>;
  criticalActivities: ActivityMetric[];
}) {
  const total = Math.max(summary.total, 1);
  const rows = [
    {
      key: "rojo_critico",
      label: "Sin reporte / cero asistentes",
      value: summary.rojo_critico,
      className: "status-rojo_critico",
      action: "Revisar hoy",
    },
    {
      key: "rojo",
      label: "Baja conversión",
      value: summary.rojo,
      className: "status-rojo",
      action: "Ajustar seguimiento",
    },
    {
      key: "amarillo",
      label: "En observación",
      value: summary.amarillo,
      className: "status-amarillo",
      action: "Mirar sede/instructor",
    },
    {
      key: "verde",
      label: "Cumple objetivo",
      value: summary.verde,
      className: "status-verde",
      action: "Replicar práctica",
    },
    {
      key: "gris",
      label: "Canceladas",
      value: summary.gris,
      className: "status-gris",
      action: "Sin gestión",
    },
  ];

  return (
    <div className="panel">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="section-title">BSC de decisiones</h2>
          <p className="section-copy text-sm">
            Prioriza actividades sin reporte, baja conversión y sedes que necesitan apoyo.
          </p>
        </div>
        <span className="badge">{summary.total} act.</span>
      </div>

      <div className="mt-5 grid gap-3">
        {rows.map((row) => {
          const percentage = Math.round((row.value / total) * 100);
          return (
            <div className="bsc-row" key={row.key}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`status-dot ${row.className}`} />
                  <div>
                    <p className="text-sm font-semibold">{row.label}</p>
                    <p className="text-xs text-[#6b756e]">{row.action}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold">{row.value}</p>
                  <p className="text-xs text-[#6b756e]">{percentage}%</p>
                </div>
              </div>
              <div className="mt-3 h-2 rounded-full bg-[#ecece6]">
                <div
                  className={`h-2 rounded-full ${row.className}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-[#e2e2da] pt-4">
        <p className="text-sm font-semibold">Dónde actuar primero</p>
        <div className="mt-3 space-y-3">
          {criticalActivities.length ? (
            criticalActivities.map((activity) => (
              <div className="flex items-start justify-between gap-3 text-sm" key={activity.id}>
                <div>
                  <p className="font-medium">{activity.city} - {activity.venue}</p>
                  <p className="mt-1 text-[#6b756e]">{activity.summary_name}</p>
                </div>
                <span className={`status-dot status-${activity.bsc_color}`} />
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6b756e]">No hay actividades críticas por ahora.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function RankingPanel({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ name: string; attendees: number; enrollments: number; conversion: number }>;
}) {
  return (
    <div className="panel">
      <h2 className="section-title">{title}</h2>
      <div className="mt-5 space-y-3">
        {rows.length ? (
          rows.map((row) => (
            <div className="rounded-md border border-[#d7d8d0] p-4" key={row.name}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{row.name}</p>
                <span className="badge">{Math.round(row.conversion * 100)}%</span>
              </div>
              <p className="mt-2 text-sm text-[#6b756e]">
                {formatNumber(row.attendees)} asistentes / {formatNumber(row.enrollments)} inscritos
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-[#6b756e]">Sin datos reportados aun.</p>
        )}
      </div>
    </div>
  );
}

async function loadDashboardData() {
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return {
      connected: false,
      monthly: [] as MonthlySummary[],
      activities: [] as ActivityMetric[],
      cityRankings: [],
      venueRankings: [],
    };
  }

  const [monthlyResult, activityResult] = await Promise.all([
    supabase.from("dashboard_monthly_summary").select("*").limit(12),
    supabase
      .from("dashboard_activity_metrics")
      .select("*")
      .order("ends_at", { ascending: false })
      .limit(200),
  ]);

  const monthly = (monthlyResult.data ?? []) as MonthlySummary[];
  const activities = (activityResult.data ?? []) as ActivityMetric[];

  return {
    connected: !monthlyResult.error && !activityResult.error,
    monthly,
    activities,
    cityRankings: buildRankings(activities, (activity) => activity.city),
    venueRankings: buildRankings(activities, (activity) => `${activity.city} - ${activity.venue}`),
  };
}

function buildRankings(
  activities: ActivityMetric[],
  getName: (activity: ActivityMetric) => string,
) {
  const map = new Map<string, { name: string; attendees: number; enrollments: number }>();

  activities.forEach((activity) => {
    const name = getName(activity);
    const current = map.get(name) ?? { name, attendees: 0, enrollments: 0 };
    current.attendees += activity.attendees ?? 0;
    current.enrollments += activity.enrollments ?? 0;
    map.set(name, current);
  });

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      conversion: row.attendees > 0 ? row.enrollments / row.attendees : 0,
    }))
    .sort((a, b) => b.attendees - a.attendees || b.conversion - a.conversion)
    .slice(0, 5);
}

function buildBscSummary(activities: ActivityMetric[]) {
  return activities.reduce(
    (summary, activity) => {
      const key = activity.bsc_color as keyof typeof summary;
      if (key in summary) summary[key] += 1;
      summary.total += 1;
      return summary;
    },
    {
      verde: 0,
      amarillo: 0,
      rojo: 0,
      rojo_critico: 0,
      gris: 0,
      total: 0,
    },
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-PE").format(value);
}
