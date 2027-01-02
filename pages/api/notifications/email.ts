import { createClient } from '@supabase/supabase-js';

interface EmailNotificationBody {
    type?: unknown;
    childId?: unknown;
    status?: unknown;
}

const getEnv = () => {
    const runtime = globalThis as typeof globalThis & {
        process?: { env?: Record<string, string | undefined> };
    };
    const env = runtime.process?.env ?? {};
    const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    const supabaseAnonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
    const resendApiKey = env.RESEND_API_KEY;
    const emailFrom = env.EMAIL_FROM;
    const appUrl = env.APP_URL || '';

    if (!supabaseUrl || !supabaseAnonKey) throw new Error('Missing Supabase server environment variables.');
    if (!resendApiKey || !emailFrom) throw new Error('Email notifications are not configured.');

    return { supabaseUrl, supabaseAnonKey, resendApiKey, emailFrom, appUrl };
};

const json = (body: Record<string, string>, status: number) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
});

export default async function handler(req: Request) {
    if (req.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);

    try {
        const authorization = req.headers.get('authorization');
        if (!authorization?.startsWith('Bearer ')) return json({ error: 'Authentication required.' }, 401);

        const body = await req.json() as EmailNotificationBody;
        const type = body.type === 'child_created' || body.type === 'measurement_created' ? body.type : null;
        const childId = typeof body.childId === 'string' ? body.childId.trim() : '';
        const status = typeof body.status === 'string' ? body.status : '';
        if (!type || !childId) return json({ error: 'A valid notification type and childId are required.' }, 400);

        const { supabaseUrl, supabaseAnonKey, resendApiKey, emailFrom, appUrl } = getEnv();
        const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
                Authorization: authorization,
                apikey: supabaseAnonKey,
            },
        });
        if (!authResponse.ok) return json({ error: 'Invalid session.' }, 401);

        const supabase = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authorization } },
        });

        const { data: child, error: childError } = await supabase
            .from('children')
            .select('first_name, last_name, parent_id')
            .eq('id', childId)
            .single();
        if (childError || !child) return json({ error: 'Child record not found.' }, 404);

        const { data: parent, error: parentError } = await supabase
            .from('profiles')
            .select('email, full_name')
            .eq('id', child.parent_id)
            .single();
        if (parentError || !parent?.email) return json({ error: 'Parent email address not found.' }, 404);

        const childName = `${child.first_name || ''} ${child.last_name || ''}`.trim() || 'your child';
        const isMeasurement = type === 'measurement_created';
        const subject = isMeasurement
            ? `${childName} has a new growth assessment`
            : `${childName} was added to your child welfare records`;
        const message = isMeasurement
            ? `A new growth assessment was recorded for ${childName}${status ? ` with status ${status}` : ''}. Please sign in to review the latest measurements.`
            : `${childName} was added to your child welfare records. Please sign in to review the profile and health information.`;
        const path = isMeasurement ? `/parent/measurements?childId=${childId}` : `/parent/growth?childId=${childId}`;
        const actionUrl = appUrl ? `${appUrl}${path}` : path;

        const resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: emailFrom,
                to: [parent.email],
                subject,
                text: `${message}\n\nOpen the portal: ${actionUrl}`,
                html: `<p>${message}</p><p><a href="${actionUrl}">Open the child welfare portal</a></p>`,
            }),
        });

        if (!resendResponse.ok) {
            console.error('Resend email error:', await resendResponse.text());
            return json({ error: 'Email provider rejected the notification.' }, 502);
        }

        return json({ message: 'Email notification sent.' }, 200);
    } catch (error) {
        console.error('Email notification error:', error);
        return json({ error: 'Unable to send email notification.' }, 500);
    }
}
