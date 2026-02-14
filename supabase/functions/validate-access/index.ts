import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const ALLOWED_TABLES = [
  "patients",
  "medical_records",
  "appointments",
  "professionals",
] as const;

type AllowedTable = (typeof ALLOWED_TABLES)[number];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Authenticate
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Não autenticado" }, 401);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } =
      await supabaseUser.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return json({ error: "Token inválido" }, 401);
    }
    const userId = claimsData.claims.sub as string;

    // 2. Parse request
    const { table, record_id } = await req.json();

    if (!table || !record_id) {
      return json({ error: "Parâmetros obrigatórios: table, record_id" }, 400);
    }

    if (!ALLOWED_TABLES.includes(table as AllowedTable)) {
      return json({ error: "Tabela não permitida" }, 400);
    }

    // 3. Resolve user's clinic from backend
    const { data: userProfile } = await supabaseAdmin
      .from("profiles")
      .select("clinic_id")
      .eq("user_id", userId)
      .single();

    if (!userProfile?.clinic_id) {
      return json({ error: "Usuário sem clínica vinculada" }, 403);
    }

    const userClinicId = userProfile.clinic_id;

    // 4. Check user roles for medical_records access
    if (table === "medical_records") {
      const { data: userRoles } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      const hasMedicalAccess = userRoles?.some(
        (r: { role: string }) =>
          r.role === "system_admin" ||
          r.role === "clinic_admin" ||
          r.role === "professional"
      );

      if (!hasMedicalAccess) {
        console.error(
          `[SECURITY] Acesso a prontuário sem permissão. user=${userId}, record=${record_id}`
        );
        return json({ error: "Acesso negado. Permissão insuficiente para prontuários." }, 403);
      }
    }

    // 5. Fetch record and validate clinic_id
    const { data: record, error: recordError } = await supabaseAdmin
      .from(table)
      .select("clinic_id")
      .eq("id", record_id)
      .single();

    if (recordError || !record) {
      // Don't reveal if record exists in another clinic
      console.error(
        `[SECURITY] Acesso a registro inexistente ou de outra clínica. user=${userId}, table=${table}, record=${record_id}`
      );
      return json({ error: "Acesso negado." }, 403);
    }

    if (record.clinic_id !== userClinicId) {
      console.error(
        `[SECURITY] Acesso cross-clinic bloqueado. user=${userId}, user_clinic=${userClinicId}, record_clinic=${record.clinic_id}, table=${table}, record=${record_id}`
      );
      return json({ error: "Acesso negado. Registro não pertence à sua clínica." }, 403);
    }

    // 6. Access granted
    return json({ success: true, clinic_id: userClinicId });
  } catch (err) {
    console.error("[ERROR] validate-access:", err);
    return json({ error: "Erro interno do servidor" }, 500);
  }
});
