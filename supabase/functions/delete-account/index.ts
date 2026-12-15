// Supabase Edge Function: delete-account
// Deletes all private storage objects for the authenticated user, then deletes the user
// from auth.users (which cascades all PostgreSQL records).
// Deploy with: supabase functions deploy delete-account
// Set secret:  supabase secrets set ALLOWED_ORIGINS=https://your-production-domain.com

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { forbiddenOriginResponse, getCorsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (!corsHeaders) {
    return forbiddenOriginResponse();
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server service role not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify caller identity via user JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = userData.user.id;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 1. Delete all storage objects belonging to this user in idea-attachments
    const { data: attRows } = await adminClient
      .from('attachments')
      .select('file_path')
      .eq('user_id', userId);

    const filePaths = (attRows ?? [])
      .map((r: { file_path: string }) => r.file_path)
      .filter(Boolean);

    if (filePaths.length > 0) {
      await adminClient.storage.from('idea-attachments').remove(filePaths);
    }

    // 2. Delete auth user (cascades profiles, ideas, categories, tags, collections, etc.)
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteErr) {
      return new Response(JSON.stringify({ error: deleteErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ deleted: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
