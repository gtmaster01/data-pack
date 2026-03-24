import { getDb } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const body = await request.json();
  const destroy = body.destroy === true;

  const existing = db.prepare('SELECT * FROM data_items WHERE id = ?').get(id) as any;
  if (!existing) {
    return NextResponse.json({ error: 'Data item not found' }, { status: 404 });
  }

  if (destroy) {
    db.prepare('DELETE FROM data_items WHERE id = ?').run(id);
    return NextResponse.json({ ok: true, destroyed: true });
  }

  // Lock for 60 minutes
  const lockTime = new Date();
  lockTime.setMinutes(lockTime.getMinutes() + 60);
  const lockStr = lockTime.toISOString();

  db.prepare('UPDATE data_items SET locked_until = ? WHERE id = ?').run(lockStr, id);

  return NextResponse.json({
    id: existing.id,
    workflowId: existing.workflow_id,
    data: JSON.parse(existing.data || '{}'),
    lockedUntil: lockStr,
  });
}
