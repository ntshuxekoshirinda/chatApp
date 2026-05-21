import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { serverPusher } from '@/lib/pusher';

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    // 1. Authenticate user session connection securely
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized session identity' }, { status: 401 });
    }

    // 2. Await the params object asynchronously (Mandatory in modern Next.js architecture)
    const { roomId } = await context.params;
    
    // 3. Extract and parse incoming transmission content payload 
    const { content } = await request.json();
    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Message content cannot be blank' }, { status: 400 });
    }

    console.log(`📝 Processing write payload for Room ID: ${roomId} from Sender ID: ${sessionUser.userId}`);

    // 4. Record new message document directly to your PostgreSQL state tables
    const newMessage = await prisma.message.create({
      data: {
        content: content.trim(),
        roomId: roomId,
        senderId: sessionUser.userId
      },
      include: { 
        sender: { 
          select: { username: true } 
        } 
      }
    });

    // 5. Broadcast clean structured JSON object live out over the Pusher pipe
    await serverPusher.trigger(roomId, 'incoming-message', newMessage);
    console.log("📡 Real-time broadcast successfully fired onto channel pipe!");

    return NextResponse.json(newMessage, { status: 201 });

  } catch (error) {
    console.error("🔥 Critical crash inside messages POST route transaction block:", error);
    return NextResponse.json({ error: 'Internal system transaction error' }, { status: 500 });
  }
}