import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getSupabasePublicConfig();
  if (!config) {
    const protectedPath = request.nextUrl.pathname === '/' || request.nextUrl.pathname === '/achievements' || request.nextUrl.pathname === '/learning-path' || request.nextUrl.pathname === '/ai-tutor' || request.nextUrl.pathname === '/error-notebook' || request.nextUrl.pathname.startsWith('/lesson/');
    if (protectedPath) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('supabase', 'missing');
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const protectedPath = request.nextUrl.pathname === '/' || request.nextUrl.pathname === '/achievements' || request.nextUrl.pathname === '/learning-path' || request.nextUrl.pathname === '/ai-tutor' || request.nextUrl.pathname === '/error-notebook' || request.nextUrl.pathname.startsWith('/lesson/');
  if (protectedPath && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return response;
}

export const config = {
  matcher: ['/', '/achievements/:path*', '/learning-path/:path*', '/lesson/:path*', '/ai-tutor/:path*', '/error-notebook/:path*'],
};
