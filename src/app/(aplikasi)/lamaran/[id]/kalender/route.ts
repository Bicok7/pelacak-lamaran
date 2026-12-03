import { getDb } from '@/db';
import { formatDate } from '@/lib/dates';
import { buildReminderIcs } from '@/lib/ics';
import { isFinal } from '@/lib/status';
import { getApplication } from '@/server/applications';
import { getCurrentUser } from '@/server/session';

export async function GET(request: Request, ctx: RouteContext<'/lamaran/[id]/kalender'>) {
  const user = await getCurrentUser();
  if (!user) return new Response('Silakan masuk dulu.', { status: 401 });

  const { id } = await ctx.params;
  const app = await getApplication(getDb(), user.id, id);
  if (!app || !app.followUpOn || isFinal(app.status)) {
    return new Response('Lamaran tidak ditemukan atau tidak punya jadwal follow-up.', { status: 404 });
  }

  const link = new URL(`/lamaran/${app.id}`, request.url).toString();
  const ics = buildReminderIcs({
    uid: `follow-up-${app.id}@pelacak-lamaran`,
    date: app.followUpOn,
    title: `Follow-up: ${app.position}, ${app.company}`,
    description: `Lamaran dikirim ${formatDate(app.appliedOn)} lewat ${app.source}.\nDetail: ${link}`,
    url: link,
  });

  const fileName = `follow-up-${app.company
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}.ics`;
  return new Response(ics, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="${fileName}"`,
      'cache-control': 'private, no-store',
    },
  });
}
