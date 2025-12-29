import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get current user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) throw new Error('Unauthorized')

    // Check if user is admin
    const { data: admin, error: adminError } = await supabaseClient
      .from('admins')
      .select('id, role')
      .eq('user_id', user.id)
      .single()

    if (adminError || !admin) throw new Error('Forbidden: Admin access required')

    // Parse request body
    const { userId, isBanned, reason } = await req.json()

    // Service role client to perform admin action
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({ is_banned: isBanned })
      .eq('id', userId)

    if (updateError) throw updateError

    // Log action
    await supabaseAdmin.from('admin_logs').insert({
      admin_id: admin.id, // Wait, I need the admin table's id, not user.id.
      action: isBanned ? 'BAN_USER' : 'UNBAN_USER',
      target_id: userId,
      details: { reason }
    })

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
