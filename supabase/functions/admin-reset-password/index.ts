// supabase/functions/admin-reset-password/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Missing authorization header.' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // 1. Identify the caller from their JWT
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) return json({ error: 'Not authenticated.' }, 401);

    // 2. Make sure the caller is an admin
    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .single();

    if (callerProfile?.role !== 'admin') return json({ error: 'Only admins can reset passwords.' }, 403);

    // 3. Validate input
    const { user_id, password } = await req.json();
    if (!user_id || typeof password !== 'string' || password.length < 8) {
      return json({ error: 'A user_id and a password of at least 8 characters are required.' }, 400);
    }

    // 4. Only allow resetting advisor accounts
    const { data: target } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user_id)
      .single();

    if (!target || target.role !== 'advisor') return json({ error: 'Advisor not found.' }, 404);

    // 5. Update the password
    const { error: updateError } = await adminClient.auth.admin.updateUserById(user_id, { password });
    if (updateError) return json({ error: updateError.message }, 400);

    return json({ success: true });
  } catch (err) {
    return json({ error: (err as Error).message || 'Unexpected error.' }, 500);
  }
});