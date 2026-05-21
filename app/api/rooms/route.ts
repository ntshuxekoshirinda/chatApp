import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    // 1. Authenticate user identity
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Fetch all rooms using the correct schema model name: chatRoom
    // NOTE: If your schema uses capital "ChatRoom", change the lower "c" to a capital "C" here.
   // Replace your existing prisma.ChatRoom.findMany query block with this:
const activeRooms = await prisma.ChatRoom.findMany({
  where: {
    participants: {
      some: {
        userId: sessionUser.userId
      }
    }
  },
  include: {
    participants: {
      where: {
        userId: {
          not: sessionUser.userId
        }
      },
      include: {
        user: {
          select: {
            id: true,
            username: true
          }
        }
      }
    },
    messages: {
      orderBy: {
        createdAt: 'desc'
      },
      take: 1,
      include: {
        sender: {
          select: {
            username: true
          }
        }
      }
    }
  },
  // FIX: Sorted by room creation date instead of non-existent updatedAt
  orderBy: {
    createdAt: 'desc'
  }
});

    // 3. Transform data structure into a clean layout mapping
    const formattedRooms = activeRooms.map(room => {
      const otherParticipant = (room as amy).participants[0]?.user;
      const latestMessage = (room as any).messages?.[0] ?? null;

      return {
        id: room.id,
        updatedAt: room.updatedAt,
        otherUser: otherParticipant ? {
          id: otherParticipant.id,
          username: otherParticipant.username
        } : { id: "unknown", username: "Deleted User" },
        lastMessage: latestMessage ? {
          content: latestMessage.content,
          createdAt: latestMessage.createdAt,
          senderName: latestMessage.sender.username
        } : null
      };
    });

    return NextResponse.json(formattedRooms, { status: 200 });

  } catch (error) {
    console.error("🔥 Error fetching active sidebar history feed:", error);
    return NextResponse.json({ error: 'Internal server query error' }, { status: 500 });
  }
}