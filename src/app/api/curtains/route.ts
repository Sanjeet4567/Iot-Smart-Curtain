import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/mongodb';
import { Curtain } from '@/lib/models';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

const curtainSchema = z.object({
  name: z.string().min(1),
  uuid: z.string().min(1),
});

// GET - Get all curtains for the logged-in user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await connectDB();

    const curtains = await Curtain.find({ userId: session.user.id }).sort({ createdAt: -1 });

    return NextResponse.json({ curtains });
  } catch (error) {
    console.error('Get curtains error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new curtain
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
    const { name, uuid } = curtainSchema.parse(body);

    await connectDB();

    // Check if UUID already exists
    const existingCurtain = await Curtain.findOne({ uuid });
    if (existingCurtain) {
      return NextResponse.json(
        { error: 'Curtain with this UUID already exists' },
        { status: 400 }
      );
    }

    const curtain = await Curtain.create({
      userId: session.user.id,
      name,
      uuid,
      currentPosition: 0,
    });

    return NextResponse.json(
      { message: 'Curtain added successfully', curtain },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create curtain error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
