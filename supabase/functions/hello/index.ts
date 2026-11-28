// Supabase Edge Function — runs on the Deno runtime (NOT Node.js).
// Node globals (Buffer, process, require, __dirname) do not exist here.
// Prefer Web APIs / Deno core APIs; import npm packages via `npm:pkg@version`.

// Type definitions for the built-in Supabase Runtime APIs (editor autocomplete only).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

// The site calls this from the browser on another origin, so the browser's
// OPTIONS preflight and every response need these headers or the call is blocked.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface HelloPayload {
  name?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  let name = 'World';

  try {
    const body = (await req.json()) as HelloPayload;
    if (body?.name) {
      name = body.name;
    }
  } catch {
    // No / invalid JSON body — fall back to the default greeting.
  }

  const data = { message: `Hello ${name}!` };

  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
