import { supabase } from '../../utils/supabaseClient';

type EmailNotificationType = 'child_created' | 'measurement_created';

export const sendEmailNotification = async (
    type: EmailNotificationType,
    childId: string,
    status?: string,
): Promise<void> => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        await fetch('/api/notifications/email', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ type, childId, status }),
        });
    } catch (error) {
        console.error('Email notification request failed:', error);
    }
};
