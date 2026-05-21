import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: Request, 
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { roomId } = await params;

    // FIX: Changed chatRoomId to roomId to match your schema
    const messages = await prisma.message.findMany({
      where: { roomId: roomId }, 
      orderBy: { createdAt: 'asc' },
      include: { 
        sender: { 
          select: { username: true } 
        } 
      }
    });

    return NextResponse.json({ name: "Conversation", messages });
  } catch (error) {
    console.error("Room History Error:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}