import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
        )

        const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
        if (authError || !user) throw new Error('Unauthorized')

        const { data: admin, error: adminError } = await supabaseClient
            .from('admins')
            .select('id')
            .eq('user_id', user.id)
            .single()

        if (adminError || !admin) throw new Error('Forbidden: Admin access required')

        const { userId, amount, reason } = await req.json()

        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        // Using RPC to increment balance safely or just direct update
        const { error: updateError } = await supabaseAdmin
            .from('users')
            .update({ balance: amount }) // Assuming this is set to absolute amount, or we could increment
            .eq('id', userId)

        if (updateError) throw updateError

        await supabaseAdmin.from('admin_logs').insert({
            admin_id: admin.id,
            action: 'UPDATE_BALANCE',
            target_id: userId,
            details: { amount, reason }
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
