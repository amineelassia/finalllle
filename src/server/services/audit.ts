
import { supabaseAdmin } from '../middleware/admin';

export class AuditLogger {
    static async log(action: string, adminEmail: string, details: any = {}) {
        try {
            await supabaseAdmin.from('audit_logs').insert({
                action,
                admin_email: adminEmail,
                details
            });
            console.log(`[AUDIT] ${action} by ${adminEmail}`);
        } catch (err) {
            console.error('[AUDIT_ERROR]', err);
        }
    }
}
