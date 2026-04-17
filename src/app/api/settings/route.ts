/**
 * 设置 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { getSettings, saveSettings } from '@/lib/storage/local';

// 获取设置
export async function GET() {
  try {
    const settings = getSettings();
    return NextResponse.json({ success: true, data: settings });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

// 更新设置
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const currentSettings = getSettings();
    const newSettings = { ...currentSettings, ...body };
    saveSettings(newSettings);
    return NextResponse.json({ success: true, data: newSettings });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
