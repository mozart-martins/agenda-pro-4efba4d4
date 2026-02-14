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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Authenticate caller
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
    const executorId = claimsData.claims.sub as string;

    // 2. Parse request
    const { action, target_user_id, clinic_id, role } = await req.json();

    if (!action || !target_user_id || !clinic_id) {
      return json({ error: "Parâmetros obrigatórios: action, target_user_id, clinic_id" }, 400);
    }

    // 3. Resolve executor's clinic and roles from backend (never trust frontend)
    const { data: executorProfile } = await supabaseAdmin
      .from("profiles")
      .select("clinic_id")
      .eq("user_id", executorId)
      .single();

    const { data: executorRoles } = await supabaseAdmin
      .from("user_roles")
      .select("role, clinic_id")
      .eq("user_id", executorId);

    const isSystemAdmin = executorRoles?.some(
      (r: { role: string }) => r.role === "system_admin"
    );
    const isClinicAdminOfTarget = executorRoles?.some(
      (r: { role: string; clinic_id: string }) =>
        r.role === "clinic_admin" && r.clinic_id === clinic_id
    );

    // 4. Authorization: only system_admin or clinic_admin of same clinic
    if (!isSystemAdmin && !isClinicAdminOfTarget) {
      console.error(
        `[SECURITY] Tentativa de alteração de role negada. executor=${executorId}, target=${target_user_id}, clinic=${clinic_id}`
      );
      return json({ error: "Acesso negado. Permissão insuficiente." }, 403);
    }

    // 5. Validate target user belongs to the clinic
    const { data: targetProfile } = await supabaseAdmin
      .from("profiles")
      .select("clinic_id")
      .eq("user_id", target_user_id)
      .single();

    if (!targetProfile || targetProfile.clinic_id !== clinic_id) {
      console.error(
        `[SECURITY] Tentativa de role cross-clinic. executor=${executorId}, target=${target_user_id}, target_clinic=${targetProfile?.clinic_id}, requested_clinic=${clinic_id}`
      );
      return json({ error: "Acesso negado. Usuário não pertence a esta clínica." }, 403);
    }

    // 6. Block self-promotion if not system_admin
    if (executorId === target_user_id && !isSystemAdmin) {
      console.error(
        `[SECURITY] Tentativa de auto-promoção. user=${executorId}`
      );
      return json({ error: "Não é permitido alterar sua própria role." }, 403);
    }

    // 7. Block non-system_admin from setting system_admin role
    if (role === "system_admin" && !isSystemAdmin) {
      console.error(
        `[SECURITY] Tentativa de definir system_admin sem permissão. executor=${executorId}`
      );
      return json({ error: "Apenas system_admin pode conceder essa role." }, 403);
    }

    // 8. Execute action
    if (action === "set") {
      if (!role) {
        return json({ error: "Parâmetro 'role' é obrigatório para action=set" }, 400);
      }

      // Check existing role
      const { data: existingRole } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", target_user_id)
        .eq("clinic_id", clinic_id)
        .single();

      if (existingRole) {
        const { error } = await supabaseAdmin
          .from("user_roles")
          .update({ role })
          .eq("id", existingRole.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseAdmin
          .from("user_roles")
          .insert({ user_id: target_user_id, clinic_id, role });
        if (error) throw error;
      }

      // Update professional status to active
      await supabaseAdmin
        .from("professionals")
        .update({ status: "active" })
        .eq("user_id", target_user_id)
        .eq("clinic_id", clinic_id);

      console.log(
        `[AUDIT] Role definida. executor=${executorId}, target=${target_user_id}, clinic=${clinic_id}, role=${role}`
      );

      return json({ success: true, message: "Role definida com sucesso" });
    }

    if (action === "remove") {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", target_user_id)
        .eq("clinic_id", clinic_id);
      if (error) throw error;

      console.log(
        `[AUDIT] Role removida. executor=${executorId}, target=${target_user_id}, clinic=${clinic_id}`
      );

      return json({ success: true, message: "Role removida com sucesso" });
    }

    return json({ error: "Action inválida. Use 'set' ou 'remove'." }, 400);
  } catch (err) {
    console.error("[ERROR] manage-role:", err);
    return json({ error: "Erro interno do servidor" }, 500);
  }
});
