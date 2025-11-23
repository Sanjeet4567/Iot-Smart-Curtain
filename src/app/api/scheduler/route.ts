import { NextRequest, NextResponse } from 'next/server';
import { ScheduleExecutor } from '@/lib/scheduler';

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    const executor = ScheduleExecutor.getInstance();

    if (action === 'start') {
      executor.start();
      return NextResponse.json({ message: 'Schedule executor started' });
    } else if (action === 'stop') {
      executor.stop();
      return NextResponse.json({ message: 'Schedule executor stopped' });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "start" or "stop"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Scheduler control error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
