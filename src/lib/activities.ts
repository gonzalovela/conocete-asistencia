export const requiredActivityColumns = [
  "mes",
  "pais",
  "ciudad",
  "sede",
  "nombre_sintesis",
  "titulo_evento",
  "tipo_actividad",
  "fecha",
  "hora_fin",
  "secretario_email",
] as const;

export type ActivityImportRow = Record<string, string>;

export type ImportError = {
  row: number;
  field: string;
  message: string;
};

export type ActivityInsert = {
  monthly_upload_id?: string;
  country: string;
  city: string;
  venue: string;
  summary_name: string;
  title: string;
  activity_type: "evento" | "clase gratis" | "otro";
  starts_at: string | null;
  ends_at: string;
  report_due_at: string;
  secretary_email: string;
  support_1_email: string | null;
  support_2_email: string | null;
  info_emails: string | null;
};

const allowedTypes = new Set(["evento", "clase gratis", "otro"]);

export function parseCsv(input: string): ActivityImportRow[] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(current.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      current = "";
    } else {
      current += char;
    }
  }

  row.push(current.trim());
  if (row.some(Boolean)) rows.push(row);

  const headers = rows[0]?.map((header) => normalizeHeader(header)) ?? [];
  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
  );
}

export function validateActivities(rows: ActivityImportRow[]) {
  const errors: ImportError[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;

    requiredActivityColumns.forEach((field) => {
      if (!row[field]?.trim()) {
        errors.push({
          row: rowNumber,
          field,
          message: `Falta ${field}. Este dato es obligatorio para programar el bot.`,
        });
      }
    });

    if (row.pais && normalizeValue(row.pais) !== "peru") {
      errors.push({
        row: rowNumber,
        field: "pais",
        message: "La version 1 solo acepta Peru.",
      });
    }

    if (row.tipo_actividad && !allowedTypes.has(normalizeValue(row.tipo_actividad))) {
      errors.push({
        row: rowNumber,
        field: "tipo_actividad",
        message: "Tipo invalido. Usa evento, clase gratis u otro.",
      });
    }

    if (row.secretario_email && !isEmail(row.secretario_email)) {
      errors.push({
        row: rowNumber,
        field: "secretario_email",
        message: "El correo del secretario no parece valido.",
      });
    }

    if (row.fecha && Number.isNaN(Date.parse(row.fecha))) {
      errors.push({
        row: rowNumber,
        field: "fecha",
        message: "La fecha debe poder interpretarse como fecha real.",
      });
    }

    if (row.hora_fin && !isTime(row.hora_fin)) {
      errors.push({
        row: rowNumber,
        field: "hora_fin",
        message: "La hora de fin debe tener formato HH:MM.",
      });
    }

    if (row.hora_inicio && !isTime(row.hora_inicio)) {
      errors.push({
        row: rowNumber,
        field: "hora_inicio",
        message: "La hora de inicio debe tener formato HH:MM.",
      });
    }
  });

  return {
    valid: errors.length === 0,
    rows,
    errors,
  };
}

export function toActivityInserts(rows: ActivityImportRow[]): ActivityInsert[] {
  return rows.map((row) => {
    const endsAt = toLimaDateTime(row.fecha, row.hora_fin);
    const startsAt = row.hora_inicio ? toLimaDateTime(row.fecha, row.hora_inicio) : null;
    const reportDueAt = new Date(new Date(endsAt).getTime() + 30 * 60 * 1000).toISOString();

    return {
      country: normalizeCountry(row.pais),
      city: clean(row.ciudad),
      venue: clean(row.sede),
      summary_name: clean(row.nombre_sintesis).toUpperCase(),
      title: clean(row.titulo_evento),
      activity_type: normalizeActivityType(row.tipo_actividad),
      starts_at: startsAt,
      ends_at: endsAt,
      report_due_at: reportDueAt,
      secretary_email: clean(row.secretario_email).toLowerCase(),
      support_1_email: emptyToNull(row.apoyo_1_email)?.toLowerCase() ?? null,
      support_2_email: emptyToNull(row.apoyo_2_email)?.toLowerCase() ?? null,
      info_emails: emptyToNull(row.informativo_emails),
    };
  });
}

function normalizeHeader(value: string) {
  return normalizeValue(value).replaceAll(" ", "_");
}

function normalizeValue(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

function clean(value: string | undefined) {
  return (value ?? "").trim();
}

function emptyToNull(value: string | undefined) {
  const cleaned = clean(value);
  return cleaned ? cleaned : null;
}

function normalizeCountry(value: string) {
  return normalizeValue(value) === "peru" ? "Peru" : clean(value);
}

function normalizeActivityType(value: string): ActivityInsert["activity_type"] {
  const normalized = normalizeValue(value);
  if (normalized === "clase gratis") return "clase gratis";
  if (normalized === "otro") return "otro";
  return "evento";
}

function toLimaDateTime(date: string, time: string) {
  return new Date(`${date.trim()}T${time.trim()}:00-05:00`).toISOString();
}
