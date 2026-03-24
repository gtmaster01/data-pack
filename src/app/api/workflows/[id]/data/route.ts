import { getDb } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// GET — list data items for a workflow, with optional variant filtering
// Query params: any key=value pairs to match against data JSON
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const url = new URL(request.url);

  // Build dynamic filters from query params
  let sql = 'SELECT * FROM data_items WHERE workflow_id = ?';
  const sqlParams: any[] = [id];

  // Filter by variant fields: ?key=value matches json_extract(data, '$.key') = value
  for (const [key, value] of url.searchParams.entries()) {
    if (key === '_unlocked') continue; // reserved param
    sql += ` AND json_extract(data, ?) = ?`;
    sqlParams.push(`$.${key}`, value);
  }

  // Optionally only return unlocked items
  if (url.searchParams.get('_unlocked') === '1') {
    sql += ` AND (locked_until IS NULL OR locked_until < datetime('now'))`;
  }

  sql += ' ORDER BY created_at ASC';

  const rows = db.prepare(sql).all(...sqlParams) as any[];
  const items = rows.map((r) => ({
    id: r.id,
    workflowId: r.workflow_id,
    data: JSON.parse(r.data || '{}'),
    lockedUntil: r.locked_until,
    createdAt: r.created_at,
  }));

  return NextResponse.json(items);
}

// POST — generate placeholder data items (for when no external data exists yet)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const body = await request.json();
  const data = JSON.stringify(body.variant ?? body.data ?? {});

  const count = body.count ?? 5;
  const items = [];
  const insert = db.prepare('INSERT INTO data_items (id, workflow_id, data) VALUES (?, ?, ?)');

  for (let i = 0; i < count; i++) {
    const itemId = crypto.randomUUID();
    insert.run(itemId, id, data);
    items.push({ id: itemId, workflowId: id, data: JSON.parse(data), lockedUntil: null });
  }

  return NextResponse.json(items, { status: 201 });
}
