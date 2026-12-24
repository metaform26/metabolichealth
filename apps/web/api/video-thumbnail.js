// YouTube thumbnail for an education video, fetched by our server so that
// opening Explore doesn't send users' IP addresses to YouTube. (Vite proxies
// the same path in development; see vite.config.ts.)
export const config = { runtime: 'edge' }

export default async function handler(req) {
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return new Response('Invalid video', { status: 400 })

  const res = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)
  if (!res.ok) return new Response('Not found', { status: 404 })
  return new Response(res.body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800',
    },
  })
}
