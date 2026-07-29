import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";

// Client com service role — nunca importar em código que roda no browser.
// Usado apenas para resolver nome/e-mail de membros a partir de auth.users,
// já que não temos tabela `profiles` e a Auth Admin API exige service role.
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
