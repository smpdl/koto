import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { destination } from '../destination';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get('token_hash');
  const target = new URL('/login', request.url);
  target.searchParams.set('next', destination(searchParams.get('next')));
  let verified = false;

  if (tokenHash && searchParams.get('type') === 'email') {
    try {
      const auth = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
      ).auth;
      const { error } = await auth.verifyOtp({ token_hash: tokenHash, type: 'email' });
      verified = !error;
    } catch {
      // The recovery screen offers a fresh confirmation email.
    }
  }

  target.searchParams.set('confirmation', verified ? 'verified' : 'invalid');
  return NextResponse.redirect(target, {
    headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}
