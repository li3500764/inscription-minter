/**
 * 铭文策略列表 API
 */
import { NextResponse } from 'next/server';
import { getAllProtocolInfos } from '@/lib/protocols/registry';

export async function GET() {
  try {
    const protocols = getAllProtocolInfos();
    return NextResponse.json({ success: true, data: protocols });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
