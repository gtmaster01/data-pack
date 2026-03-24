import { getDb } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// POST /api/ingest/{token} — external systems push data here
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();

  // Find workflow by token
  const wf = db.prepare('SELECT id, active, config FROM workflows WHERE token = ?').get(token) as any;
  if (!wf) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 404 });
  }
  if (!wf.active) {
    return NextResponse.json({ error: 'Pipeline is disabled' }, { status: 403 });
  }

  const config = JSON.parse(wf.config || '{}');
  if (config.inboundEnabled === false) {
    return NextResponse.json({ error: 'Inbound endpoint is disabled for this pipeline' }, { status: 403 });
  }

  const body = await request.json();
  const id = crypto.randomUUID();

  db.prepare('INSERT INTO data_items (id, workflow_id, data) VALUES (?, ?, ?)').run(
    id, wf.id, JSON.stringify(body)
  );

  return NextResponse.json({ ok: true, id, workflowId: wf.id }, { status: 201 });
}

// GET /api/ingest/{token} — check if endpoint is alive
export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();

  const wf = db.prepare('SELECT id, name, active FROM workflows WHERE token = ?').get(token) as any;
  if (!wf) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 404 });
  }

  return NextResponse.json({
    pipeline: wf.name,
    active: !!wf.active,
    status: wf.active ? 'ACCEPTING_DATA' : 'DISABLED',
  });
}
