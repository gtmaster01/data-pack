import { getDb, generateToken } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM workflows ORDER BY created_at ASC').all() as any[];
  const workflows = rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    active: !!r.active,
    ownerId: r.owner_id,
    token: r.token,
    ...JSON.parse(r.config || '{}'),
  }));
  return NextResponse.json(workflows);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();
  const id = body.id || `wf_${Date.now()}`;
  const token = generateToken(id);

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
    'INSERT INTO workflows (id, name, description, active, owner_id, token, config) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, description ?? '', active ? 1 : 0, ownerId ?? null, token, config);

  const created = db.prepare('SELECT * FROM workflows WHERE id = ?').get(id) as any;
  return NextResponse.json({
    id: created.id,
    name: created.name,
    description: created.description,
    active: !!created.active,
    ownerId: created.owner_id,
    token: created.token,
    ...JSON.parse(created.config || '{}'),
  }, { status: 201 });
}
