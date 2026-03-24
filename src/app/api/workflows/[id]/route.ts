import { getDb } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function rowToWorkflow(r: any) {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    active: !!r.active,
    ownerId: r.owner_id,
    token: r.token,
    ...JSON.parse(r.config || '{}'),
  };
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const row = db.prepare('SELECT * FROM workflows WHERE id = ?').get(id) as any;
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(rowToWorkflow(row));
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const body = await request.json();

  const { name, description, active, ownerId, inputs, outputs, tags, apiPayloadJson, triggerMethod, triggerUrl, triggerAuthHeader, triggerBody, triggerTimeout, inboundEnabled, triggerEnabled } = body;

  const config = JSON.stringify({
    inputs: inputs ?? [],
    outputs: outputs ?? [],
    tags: tags ?? [],
    apiPayloadJson: apiPayloadJson ?? '',
    triggerMethod: triggerMethod ?? '',
    triggerUrl: triggerUrl ?? '',
    triggerAuthHeader: triggerAuthHeader ?? '',
    triggerBody: triggerBody ?? '',
    triggerTimeout: triggerTimeout ?? 60,
    inboundEnabled: inboundEnabled !== false,
    triggerEnabled: triggerEnabled !== false,
  });

  db.prepare(
    `UPDATE workflows SET name = ?, description = ?, active = ?, owner_id = ?, config = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(name, description ?? '', active ? 1 : 0, ownerId ?? null, config, id);

  const row = db.prepare('SELECT * FROM workflows WHERE id = ?').get(id) as any;
  return NextResponse.json(rowToWorkflow(row));
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  db.prepare('DELETE FROM workflows WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
