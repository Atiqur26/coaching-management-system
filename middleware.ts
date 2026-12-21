
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookies: { name: string; value: string; options: any }[]) {
          cookies.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const pathname = request.nextUrl.pathname;

  // Public pages: Login and Password Reset
  const isPublicPath =
    pathname === '/login' ||
    pathname === '/update-password';

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in: allow public pages only
  if (!user && !isPublicPath) {
    return NextResponse.redirect(
      new URL('/login', request.url)
    );
  }

  // Already logged in: redirect Login to Dashboard
  if (user && pathname === '/login') {
    return NextResponse.redirect(
      new URL('/dashboard', request.url)
    );
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
