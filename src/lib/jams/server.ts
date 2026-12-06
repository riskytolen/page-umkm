import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { fetchJamsData } from "./queries";

/**
 * Data awal untuk provider client. Dibaca sekali per request setelah guard auth.
 */
export const getJamsData = cache(async () => {
  const supabase = await createClient();
  return fetchJamsData(supabase);
});
