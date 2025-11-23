import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Schedule } from '@/lib/models';
import { ScheduleExecutor } from '@/lib/scheduler';

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    if (action === 'test') {
      // Manually trigger schedule check for testing
      const executor = ScheduleExecutor.getInstance();
      
      // Get current time and schedules for debugging
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      const currentDay = now.getDay();
      
      await connectDB();
      
      const allSchedules = await Schedule.find().populate('curtainId');
      const enabledSchedules = await Schedule.find({ enabled: true }).populate('curtainId');
      
      return NextResponse.json({
        message: 'Schedule test completed',
        debug: {
          currentTime,
          currentDay,
          dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][currentDay],
          totalSchedules: allSchedules.length,
          enabledSchedules: enabledSchedules.length,
          schedules: enabledSchedules.map(s => ({
            name: s.name,
            time: s.time,
            daysOfWeek: s.daysOfWeek,
            position: s.position,
            enabled: s.enabled,
            curtainName: (s.curtainId as any)?.name || 'No curtain'
          }))
        }
      });
    }

    if (action === 'start') {
      ScheduleExecutor.getInstance().start();
      return NextResponse.json({ message: 'Scheduler started' });
    }

    if (action === 'stop') {
      ScheduleExecutor.getInstance().stop();
      return NextResponse.json({ message: 'Scheduler stopped' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Scheduler test error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: (error as Error).message },
      { status: 500 }
    );
  }
}