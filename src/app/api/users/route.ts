import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users ORDER BY id ASC').all();
  return NextResponse.json(users);
}
