import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/mongodb';
import { Schedule, Curtain } from '@/lib/models';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

const scheduleSchema = z.object({
  curtainId: z.string(),
  name: z.string().min(1),
  position: z.number().min(0).max(100),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/), // HH:mm format
  daysOfWeek: z.array(z.number().min(0).max(6)).optional(),
  enabled: z.boolean().optional(),
});

// GET - Get all schedules for a curtain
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
    const curtainId = searchParams.get('curtainId');

    await connectDB();

    const query: any = { userId: session.user.id };
    if (curtainId) {
      query.curtainId = curtainId;
    }

    const schedules = await Schedule.find(query)
      .populate('curtainId', 'name uuid')
      .sort({ time: 1 });

    return NextResponse.json({ schedules });
  } catch (error) {
    console.error('Get schedules error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new schedule
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const data = scheduleSchema.parse(body);

    await connectDB();

    // Verify curtain belongs to user
    const curtain = await Curtain.findOne({
      _id: data.curtainId,
      userId: session.user.id,
    });

    if (!curtain) {
      return NextResponse.json(
        { error: 'Curtain not found' },
        { status: 404 }
      );
    }

    const schedule = await Schedule.create({
      ...data,
      userId: session.user.id,
    });

    return NextResponse.json(
      { message: 'Schedule created successfully', schedule },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create schedule error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
