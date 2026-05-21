import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    // 1. Authenticate user identity session
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized session' }, { status: 401 });
    }

    // 2. Extract and validate target user parameters
    const { targetUserId } = await request.json();
    if (!targetUserId) {
      return NextResponse.json({ error: 'Missing target user identity' }, { status: 400 });
    }

    if (targetUserId === sessionUser.userId) {
      return NextResponse.json({ error: 'You cannot open a chat session with yourself' }, { status: 400 });
    }

    // 3. Security Check: Verify that an ACCEPTED friendship exists between the two users
    const verifiedFriendship = await prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: sessionUser.userId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: sessionUser.userId }
        ]
      }
    });

    if (!verifiedFriendship) {
      return NextResponse.json({ 
        error: 'Access Denied: You must be accepted friends with this user to start a conversation.' 
      }, { status: 403 });
    }

    // 4. Optimization Check: See if a direct (non-group) chat room already exists between them
    const existingRoom = await prisma.ChatRoom.findFirst({
      where: {
        isGroup: false,
        AND: [
          { participants: { some: { userId: sessionUser.userId } } },
          { participants: { some: { userId: targetUserId } } }
        ]
      },
      select: { id: true }
    });

    if (existingRoom) {
      console.log(`✨ Re-using existing ChatRoom found for connection: ${existingRoom.id}`);
      return NextResponse.json({ roomId: existingRoom.id }, { status: 200 });
    }

    // 5. Transaction Block: Atomically generate the ChatRoom and register both users as participants
    console.log(`🏗️ Creating brand new ChatRoom channel for users: ${sessionUser.userId} & ${targetUserId}`);
    
    const newRoom = await prisma.ChatRoom.create({
      data: {
        isGroup: false,
        participants: {
          create: [
            { userId: sessionUser.userId },
            { userId: targetUserId }
          ]
        }
      },
      select: { id: true }
    });

    return NextResponse.json({ roomId: newRoom.id }, { status: 201 });

  } catch (error) {
    console.error("🔥 Error initializing chat session route:", error);
    return NextResponse.json({ error: 'Internal system setup transaction failure' }, { status: 500 });
  }
}