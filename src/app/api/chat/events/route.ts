import { NextResponse } from "next/server";
import { createSupabaseServerClient, type SupabaseServerClient } from "@/lib/supabase/server";

type ConversationStep =
  | "awaiting_attendees"
  | "awaiting_enrollments"
  | "awaiting_instructor"
  | "complete";

type ChatEvent = {
  type?: "ADDED_TO_SPACE" | "MESSAGE" | "REMOVED_FROM_SPACE" | string;
  space?: {
    name?: string;
    type?: "DM" | "ROOM" | "SPACE" | string;
    displayName?: string;
  };
  user?: {
    name?: string;
    displayName?: string;
    email?: string;
  };
  message?: {
    name?: string;
    text?: string;
    sender?: {
      name?: string;
      displayName?: string;
      email?: string;
    };
  };
  chat?: {
    user?: {
      name?: string;
      displayName?: string;
      email?: string;
    };
    messagePayload?: {
      message?: {
        text?: string;
        sender?: {
          name?: string;
          displayName?: string;
          email?: string;
        };
      };
    };
    addedToSpacePayload?: unknown;
    removedFromSpacePayload?: unknown;
    appCommandPayload?: {
      message?: {
        text?: string;
        sender?: {
          displayName?: string;
          email?: string;
        };
      };
    };
  };
};

type Activity = {
  id: string;
  title: string;
  city: string;
  venue: string;
  status: string;
  report_due_at: string;
};

type Conversation = {
  id: string;
  activity_id: string;
  participant_email: string;
  step: ConversationStep;
};

const COURSE_NAME = "Conócete a ti mismo";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "conocete-google-chat-bot",
    expectedMethod: "POST",
  });
}

export async function POST(request: Request) {
  let event: ChatEvent;

  try {
    event = (await request.json()) as ChatEvent;
  } catch {
    return chatText("No pude leer el mensaje. Intenta nuevamente.", false, 400);
  }

  const isAddOnEvent = Boolean(event.chat);
  const eventType = getEventType(event);

  if (eventType === "ADDED_TO_SPACE") {
    return chatText(
      "Hola, soy Conocete Bot. Ya puedo recibir mensajes por DM para registrar asistencia de actividades.",
      isAddOnEvent,
    );
  }

  if (eventType === "REMOVED_FROM_SPACE") {
    return NextResponse.json({ ok: true });
  }

  const text = getMessageText(event);
  const senderEmail =
    event.message?.sender?.email ??
    event.user?.email ??
    event.chat?.messagePayload?.message?.sender?.email ??
    event.chat?.appCommandPayload?.message?.sender?.email ??
    event.chat?.user?.email ??
    null;
  const senderName =
    event.message?.sender?.displayName ??
    event.user?.displayName ??
    event.chat?.messagePayload?.message?.sender?.displayName ??
    event.chat?.appCommandPayload?.message?.sender?.displayName ??
    event.chat?.user?.displayName ??
    "secretario";

  if (!senderEmail) {
    return chatText(
      "No pude identificar tu correo. Escribeme por DM desde tu cuenta de Google Chat.",
      isAddOnEvent,
    );
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return chatText(
      "Supabase no esta configurado todavia. Puedo responder, pero no guardar reportes.",
      isAddOnEvent,
    );
  }

  if (!text || /^(ayuda|help|hola|inicio)$/i.test(text)) {
    const context = await getOrCreateConversation(supabase, senderEmail);
    if (!context) {
      return chatText(
        `Hola ${senderName}. No encuentro actividades pendientes asignadas a tu correo.`,
        isAddOnEvent,
      );
    }
    return chatText(promptForStep(context.activity, context.conversation.step), isAddOnEvent);
  }

  const context = await getOrCreateConversation(supabase, senderEmail);
  if (!context) {
    return chatText("No encuentro actividades pendientes asignadas a tu correo.", isAddOnEvent);
  }

  if (/cancelad[ao]/i.test(text)) {
    await markCancelled(supabase, context.activity.id, context.conversation.id);
    return chatText(
      `Listo, marque como cancelada la actividad "${context.activity.title}" de ${context.activity.city} - ${context.activity.venue}.`,
      isAddOnEvent,
    );
  }

  if (context.conversation.step === "awaiting_attendees") {
    const value = parsePositiveInteger(text);
    if (value === null) {
      return chatText(
        `Necesito solo un numero. ${promptForStep(context.activity, "awaiting_attendees")}`,
        isAddOnEvent,
      );
    }

    await upsertReport(supabase, context.activity.id, senderEmail, { attendees: value });
    await setConversationStep(supabase, context.conversation.id, "awaiting_enrollments");
    await setActivityStatus(supabase, context.activity.id, "pendiente_reporte");
    return chatText(
      `Recibido: ${value} asistentes.\n\n${promptForStep(context.activity, "awaiting_enrollments")}`,
      isAddOnEvent,
    );
  }

  if (context.conversation.step === "awaiting_enrollments") {
    const value = parsePositiveInteger(text);
    if (value === null) {
      return chatText(
        `Necesito solo un numero. ${promptForStep(context.activity, "awaiting_enrollments")}`,
        isAddOnEvent,
      );
    }

    await upsertReport(supabase, context.activity.id, senderEmail, { enrollments: value });
    await setConversationStep(supabase, context.conversation.id, "awaiting_instructor");
    return chatText(
      `Recibido: ${value} inscritos.\n\n${promptForStep(context.activity, "awaiting_instructor")}`,
      isAddOnEvent,
    );
  }

  if (context.conversation.step === "awaiting_instructor") {
    await upsertReport(supabase, context.activity.id, senderEmail, {
      instructor_name: text,
      completed_at: new Date().toISOString(),
    });
    await setConversationStep(supabase, context.conversation.id, "complete");
    await setActivityStatus(supabase, context.activity.id, "reportada");
    return chatText(
      `Gracias. Reporte completo para "${context.activity.title}": asistentes, inscritos e instructor registrados.`,
      isAddOnEvent,
    );
  }

  return chatText(
    "Este reporte ya esta completo. Si hubo un error, comunicate con el equipo encargado.",
    isAddOnEvent,
  );
}

function chatText(text: string, isAddOnEvent = false, status = 200) {
  if (isAddOnEvent) {
    return NextResponse.json(
      {
        hostAppDataAction: {
          chatDataAction: {
            createMessageAction: {
              message: { text },
            },
          },
        },
      },
      { status },
    );
  }

  return NextResponse.json({ text }, { status });
}

function getEventType(event: ChatEvent) {
  if (event.type) return event.type;
  if (event.chat?.addedToSpacePayload) return "ADDED_TO_SPACE";
  if (event.chat?.removedFromSpacePayload) return "REMOVED_FROM_SPACE";
  if (event.chat?.messagePayload || event.chat?.appCommandPayload) return "MESSAGE";
  return undefined;
}

function getMessageText(event: ChatEvent) {
  return (
    event.message?.text ??
    event.chat?.messagePayload?.message?.text ??
    event.chat?.appCommandPayload?.message?.text ??
    ""
  ).trim();
}

async function getOrCreateConversation(supabase: SupabaseServerClient, email: string) {
  const existing = await getOpenConversation(supabase, email);
  if (existing) return existing;

  const activity = await findNextPendingActivity(supabase, email);
  if (!activity) return null;

  const { data: conversation, error } = await supabase
    .from("bot_conversations")
    .insert({
      activity_id: activity.id,
      participant_email: email,
      step: "awaiting_attendees",
      last_prompt_at: new Date().toISOString(),
    })
    .select("id, activity_id, participant_email, step")
    .single();

  if (error || !conversation) return null;
  return { activity, conversation: conversation as Conversation };
}

async function getOpenConversation(supabase: SupabaseServerClient, email: string) {
  const { data: conversation } = await supabase
    .from("bot_conversations")
    .select("id, activity_id, participant_email, step")
    .eq("participant_email", email)
    .neq("step", "complete")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!conversation) return null;

  const { data: activity } = await supabase
    .from("activities")
    .select("id, title, city, venue, status, report_due_at")
    .eq("id", conversation.activity_id)
    .maybeSingle();

  if (!activity || activity.status === "cancelada" || activity.status === "reportada") {
    await setConversationStep(supabase, conversation.id, "complete");
    return null;
  }

  return { activity: activity as Activity, conversation: conversation as Conversation };
}

async function findNextPendingActivity(supabase: SupabaseServerClient, email: string) {
  const { data } = await supabase
    .from("activities")
    .select("id, title, city, venue, status, report_due_at")
    .or(`secretary_email.eq.${email},support_1_email.eq.${email},support_2_email.eq.${email}`)
    .not("status", "in", "(cancelada,reportada)")
    .order("report_due_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (data as Activity | null) ?? null;
}

async function setConversationStep(
  supabase: SupabaseServerClient,
  conversationId: string,
  step: ConversationStep,
) {
  await supabase
    .from("bot_conversations")
    .update({
      step,
      updated_at: new Date().toISOString(),
      completed_at: step === "complete" ? new Date().toISOString() : null,
    })
    .eq("id", conversationId);
}

async function setActivityStatus(
  supabase: SupabaseServerClient,
  activityId: string,
  status: "pendiente_reporte" | "reportada" | "cancelada",
) {
  await supabase.from("activities").update({ status }).eq("id", activityId);
}

async function markCancelled(
  supabase: SupabaseServerClient,
  activityId: string,
  conversationId: string,
) {
  await Promise.all([
    setActivityStatus(supabase, activityId, "cancelada"),
    setConversationStep(supabase, conversationId, "complete"),
  ]);
}

async function upsertReport(
  supabase: SupabaseServerClient,
  activityId: string,
  reportedByEmail: string,
  values: Partial<{
    attendees: number;
    enrollments: number;
    instructor_name: string;
    completed_at: string;
  }>,
) {
  const { data: existing } = await supabase
    .from("activity_reports")
    .select("id")
    .eq("activity_id", activityId)
    .maybeSingle();

  const payload = {
    ...values,
    reported_by_email: reportedByEmail,
  };

  if (existing?.id) {
    await supabase.from("activity_reports").update(payload).eq("id", existing.id);
    return;
  }

  await supabase.from("activity_reports").insert({
    activity_id: activityId,
    ...payload,
  });
}

function promptForStep(activity: Activity, step: ConversationStep) {
  if (step === "awaiting_attendees") {
    return `Cuantos asistentes tuviste en "${activity.title}" (${activity.city} - ${activity.venue})?`;
  }

  if (step === "awaiting_enrollments") {
    return `Cuantos se inscribieron al curso "${COURSE_NAME}" desde "${activity.title}"?`;
  }

  if (step === "awaiting_instructor") {
    return `Cual fue el instructor de la actividad "${activity.title}"?`;
  }

  return "Este reporte ya esta completo.";
}

function parsePositiveInteger(text: string) {
  if (!/^\d+$/.test(text.trim())) return null;
  return Number(text);
}
