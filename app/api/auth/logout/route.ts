import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST() {
  const user = await getCurrentUser();

  if (user) {
    // Set user offline in database
    await prisma.user.update({
      where: { id: user.userId },
      data: { isOnline: false }
    });
  }

  const response = NextResponse.json({ success: true });
  
  // Wipe out the cookie
  response.cookies.set('auth_token', '', { maxAge: 0, path: '/' });
  
  return response;
}