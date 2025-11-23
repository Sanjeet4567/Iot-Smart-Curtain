import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/mongodb';
import { Curtain } from '@/lib/models';
import { authOptions } from '@/lib/auth';
import { publishCurtainCommand } from '@/lib/mqtt';
import { z } from 'zod';

const updatePositionSchema = z.object({
  position: z.number().min(0).max(100),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { position } = updatePositionSchema.parse(body);

    await connectDB();

    const curtain = await Curtain.findOne({
      _id: id,
      userId: session.user.id,
    });

    if (!curtain) {
      return NextResponse.json(
        { error: 'Curtain not found' },
        { status: 404 }
      );
    }

    // Publish to MQTT
    try {
      await publishCurtainCommand(curtain.uuid, position);
    } catch (mqttError) {
      console.error('MQTT publish error:', mqttError);
      return NextResponse.json(
        { error: 'Failed to send command to curtain' },
        { status: 500 }
      );
    }

    // Update database
    curtain.currentPosition = position;
    curtain.lastUpdated = new Date();
    await curtain.save();

    return NextResponse.json({
      message: 'Curtain position updated',
      curtain,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update curtain error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    await connectDB();

    const curtain = await Curtain.findOneAndDelete({
      _id: id,
      userId: session.user.id,
    });

    if (!curtain) {
      return NextResponse.json(
        { error: 'Curtain not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Curtain deleted successfully',
    });
  } catch (error) {
    console.error('Delete curtain error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
