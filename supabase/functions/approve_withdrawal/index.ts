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

        const { withdrawalId, status } = await req.json()
        if (!['APPROVED', 'REJECTED'].includes(status)) throw new Error('Invalid status')

        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        const { error: updateError } = await supabaseAdmin
            .from('withdrawals')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', withdrawalId)

        if (updateError) throw updateError

        await supabaseAdmin.from('admin_logs').insert({
            admin_id: admin.id,
            action: `WITHDRAWAL_${status}`,
            target_id: withdrawalId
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
