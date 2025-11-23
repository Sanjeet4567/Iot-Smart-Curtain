import connectDB from './mongodb';
import { Schedule, Curtain } from './models';
import { publishCurtainCommand } from './mqtt';
import { format, parse } from 'date-fns';

export class ScheduleExecutor {
  private static instance: ScheduleExecutor;
  private intervalId: NodeJS.Timeout | null = null;
  private lastCheckMinute = -1;

  private constructor() {}

  static getInstance(): ScheduleExecutor {
    if (!ScheduleExecutor.instance) {
      ScheduleExecutor.instance = new ScheduleExecutor();
    }
    return ScheduleExecutor.instance;
  }

  start() {
    if (this.intervalId) {
      console.log('Schedule executor already running');
      return;
    }

    console.log('Starting schedule executor...');
    
    // Check every 30 seconds
    this.intervalId = setInterval(() => {
      this.checkSchedules();
    }, 30000);

    // Also check immediately
    this.checkSchedules();
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('Schedule executor stopped');
    }
  }

  private async checkSchedules() {
    try {
      const now = new Date();
      const currentMinute = now.getHours() * 60 + now.getMinutes();
      const currentDay = now.getDay();
      const currentTime = format(now, 'HH:mm');

      console.log(`[Scheduler] Checking schedules at ${currentTime}, day ${currentDay}`);

      // Only execute once per minute
      if (currentMinute === this.lastCheckMinute) {
        return;
      }
      this.lastCheckMinute = currentMinute;

      await connectDB();

      // First, let's see all schedules for debugging
      const allSchedules = await Schedule.find({ enabled: true }).populate('curtainId');
      console.log(`[Scheduler] Found ${allSchedules.length} enabled schedules total`);
      
      allSchedules.forEach(schedule => {
        console.log(`[Scheduler] Schedule "${schedule.name}" - Time: ${schedule.time}, Days: [${schedule.daysOfWeek}], Position: ${schedule.position}%`);
      });

      // Find all enabled schedules that match the current time and day
      // NOTE: daysOfWeek is an array, so we need to check if currentDay is IN the array
      const schedules = await Schedule.find({
        enabled: true,
        time: currentTime,
        daysOfWeek: { $in: [currentDay] },
      }).populate('curtainId');

      console.log(`[Scheduler] Found ${schedules.length} matching schedule(s) for ${currentTime} on day ${currentDay}`);

      if (schedules.length === 0) {
        return;
      }

      console.log(`Found ${schedules.length} schedule(s) to execute at ${currentTime}`);

      for (const schedule of schedules) {
        try {
          const curtain = schedule.curtainId as any;
          
          if (!curtain) {
            console.error(`Curtain not found for schedule ${schedule._id}`);
            continue;
          }

          console.log(
            `Executing schedule "${schedule.name}" for curtain "${curtain.name}" (${curtain.uuid}) - Position: ${schedule.position}%`
          );

          // Publish to MQTT
          await publishCurtainCommand(curtain.uuid, schedule.position);

          // Update curtain position in database
          await Curtain.findByIdAndUpdate(curtain._id, {
            currentPosition: schedule.position,
            lastUpdated: new Date(),
          });

          console.log(`Successfully executed schedule "${schedule.name}"`);
        } catch (error) {
          console.error(`Failed to execute schedule ${schedule._id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error checking schedules:', error);
    }
  }
}

// Auto-start the schedule executor in both development and production
console.log('Auto-starting schedule executor...');
ScheduleExecutor.getInstance().start();
