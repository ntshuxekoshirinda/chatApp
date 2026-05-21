import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// ==========================================
// 1. GET: Fetch user's friends list & invites
// ==========================================
export async function GET() {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Pull all relations where this user is either the sender OR receiver
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: sessionUser.userId },
          { receiverId: sessionUser.userId }
        ]
      },
      include: {
        sender: { select: { id: true, username: true, avatarUrl: true, isOnline: true } },
        receiver: { select: { id: true, username: true, avatarUrl: true, isOnline: true } }
      }
    });

    // Sort into active friends, incoming requests, and outgoing requests
    const activeFriends: any[] = [];
    const incomingRequests: any[] = [];
    const outgoingRequests: any[] = [];

    friendships.forEach((rel) => {
      if (rel.status === 'ACCEPTED') {
        // Friend is the person who is NOT us
        const friendData = rel.senderId === sessionUser.userId ? rel.receiver : rel.sender;
        activeFriends.push({ friendshipId: rel.id, ...friendData });
      } else if (rel.status === 'PENDING') {
        if (rel.receiverId === sessionUser.userId) {
          incomingRequests.push({ friendshipId: rel.id, ...rel.sender });
        } else {
          outgoingRequests.push({ friendshipId: rel.id, ...rel.receiver });
        }
      }
    });

    return NextResponse.json({ activeFriends, incomingRequests, outgoingRequests }, { status: 200 });

  } catch (error) {
    console.error("🔥 Error reading friendship lists:", error);
    return NextResponse.json({ error: 'Internal server query error' }, { status: 500 });
  }
}

// ==========================================
// 2. POST: Send a Friend Request
// ==========================================
export async function POST(request: Request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { targetUserId } = await request.json();
    if (!targetUserId) {
      return NextResponse.json({ error: 'Missing target user identity' }, { status: 400 });
    }

    if (targetUserId === sessionUser.userId) {
      return NextResponse.json({ error: 'You cannot friend request yourself' }, { status: 400 });
    }

    // Check if any relationship block already exists
    const existingRelation = await prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId: sessionUser.userId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: sessionUser.userId }
        ]
      }
    });

    if (existingRelation) {
      if (existingRelation.status === 'ACCEPTED') {
        return NextResponse.json({ error: 'You are already friends with this user' }, { status: 400 });
      }
      return NextResponse.json({ error: 'A friend request is already pending between you' }, { status: 400 });
    }

    // Create the pending friendship record
    const newRequest = await prisma.friendship.create({
      data: {
        senderId: sessionUser.userId,
        receiverId: targetUserId,
        status: 'PENDING'
      }
    });

    return NextResponse.json({ message: 'Friend request sent successfully!', data: newRequest }, { status: 201 });

  } catch (error) {
    console.error("🔥 Error creating friend request:", error);
    return NextResponse.json({ error: 'Internal request transmission error' }, { status: 500 });
  }
}

// ==========================================
// 3. PATCH: Accept an incoming invite
// ==========================================
export async function PATCH(request: Request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { friendshipId } = await request.json();
    if (!friendshipId) {
      return NextResponse.json({ error: 'Missing friendship row identifier' }, { status: 400 });
    }

    // Confirm that the request exists and is actually addressed to this user
    const requestTarget = await prisma.friendship.findUnique({
      where: { id: friendshipId }
    });

    if (!requestTarget || requestTarget.receiverId !== sessionUser.userId) {
      return NextResponse.json({ error: 'Friend request not found or unaddressable' }, { status: 404 });
    }

    // Update status to ACCEPTED
    const activeFriendship = await prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: 'ACCEPTED' }
    });

    return NextResponse.json({ message: 'Friend request accepted!', data: activeFriendship }, { status: 200 });

  } catch (error) {
    console.error("🔥 Error accepting friend invite:", error);
    return NextResponse.json({ error: 'Internal record update error' }, { status: 500 });
  }
}

// ==========================================
// 4. DELETE: Unfriend or Decline/Cancel Invite
// ==========================================
export async function DELETE(request: Request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { friendshipId } = await request.json();
    if (!friendshipId) {
      return NextResponse.json({ error: 'Missing row parameters' }, { status: 400 });
    }

    // Ensure user is part of this connection row
    const targetRelation = await prisma.friendship.findUnique({
      where: { id: friendshipId }
    });

    if (!targetRelation || (targetRelation.senderId !== sessionUser.userId && targetRelation.receiverId !== sessionUser.userId)) {
      return NextResponse.json({ error: 'Relation mapping record missing or un-editable' }, { status: 404 });
    }

    await prisma.friendship.delete({
      where: { id: friendshipId }
    });

    return NextResponse.json({ message: 'Friendship connection severed successfully' }, { status: 200 });

  } catch (error) {
    console.error("🔥 Error deleting friendship entry:", error);
    return NextResponse.json({ error: 'Internal record purge error' }, { status: 500 });
  }
}