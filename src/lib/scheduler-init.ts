// This file ensures the scheduler starts when the app initializes
import { ScheduleExecutor } from '@/lib/scheduler';

// Start scheduler when the app loads
if (typeof window === 'undefined') { // Only run on server side
  console.log('🕒 Initializing schedule executor...');
  const executor = ScheduleExecutor.getInstance();
  executor.start();
}

export {};