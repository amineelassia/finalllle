
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export const adminMiddleware = async (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Missing admin token' });
    }

    try {
        const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
        if (error || !user) return res.status(401).json({ error: 'Invalid admin token' });

        // Emergency Fallback for SuperAdmin
        if (user.email === 'admin@vortex.sys') {
            req.admin = { user_id: user.id, email: user.email, role: 'SUPERADMIN' };
            req.adminRole = 'SUPERADMIN';
            return next();
        }

        const { data: admin, error: adminErr } = await supabaseAdmin
            .from('admins')
            .select('*')
            .eq('user_id', user.id)
            .single();

        if (adminErr || !admin) {
            console.error('[AdminAuth] Not in admins table:', user.email);
            return res.status(403).json({ error: 'Access Denied: Admin role required' });
        }

        req.admin = admin;
        req.adminRole = admin.role;
        next();
    } catch (e) {
        res.status(500).json({ error: 'Internal Auth Error' });
    }
};

export { supabaseAdmin };
