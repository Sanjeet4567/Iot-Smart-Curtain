import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/mongodb';
import { Schedule, Curtain } from '@/lib/models';
import { authOptions } from '@/lib/auth';
import { WeatherService, AutoControlPreferences, DEFAULT_AUTO_PREFERENCES } from '@/lib/weather';
import { format } from 'date-fns';

// POST - Enable auto control mode for a curtain
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { curtainId, preferences, location } = await request.json();

    if (!curtainId) {
      return NextResponse.json(
        { error: 'Curtain ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify curtain ownership
    const curtain = await Curtain.findOne({ 
      _id: curtainId, 
      userId: session.user.id 
    });

    if (!curtain) {
      return NextResponse.json(
        { error: 'Curtain not found' },
        { status: 404 }
      );
    }

    // Merge with default preferences
    const autoPreferences: AutoControlPreferences = {
      ...DEFAULT_AUTO_PREFERENCES,
      ...preferences
    };

    // Get current weather data
    const weatherData = await WeatherService.getWeatherData(location);

    if (!weatherData) {
      return NextResponse.json(
        { error: 'Failed to fetch weather data' },
        { status: 500 }
      );
    }

    // Generate auto schedules based on weather
    const autoSchedules = WeatherService.generateAutoSchedules(weatherData, autoPreferences);

    // Clear existing auto-generated schedules for this curtain
    await Schedule.deleteMany({
      curtainId,
      userId: session.user.id,
      name: { $regex: /^Auto:/ } // Auto-generated schedules start with "Auto:"
    });

    // Create new auto schedules
    const schedulesToCreate = autoSchedules.map(schedule => ({
      userId: session.user.id,
      curtainId,
      name: `Auto: ${schedule.reason}`,
      position: schedule.position,
      time: schedule.time,
      daysOfWeek: [new Date().getDay()], // Today only
      enabled: schedule.enabled,
    }));

    if (schedulesToCreate.length > 0) {
      await Schedule.insertMany(schedulesToCreate);
    }

    return NextResponse.json({
      message: 'Auto control mode activated',
      weather: weatherData,
      schedules: autoSchedules,
      created: schedulesToCreate.length
    });

  } catch (error) {
    console.error('Auto control error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET - Get current weather and suggested schedules
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const location = searchParams.get('location') || 'auto';

    // Get current weather data
    const weatherData = await WeatherService.getWeatherData(location);

    if (!weatherData) {
      return NextResponse.json(
        { error: 'Failed to fetch weather data' },
        { status: 500 }
      );
    }

    // Generate suggested schedules with default preferences
    const suggestedSchedules = WeatherService.generateAutoSchedules(weatherData, DEFAULT_AUTO_PREFERENCES);

    return NextResponse.json({
      weather: weatherData,
      suggestedSchedules,
      defaultPreferences: DEFAULT_AUTO_PREFERENCES
    });

  } catch (error) {
    console.error('Weather fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}