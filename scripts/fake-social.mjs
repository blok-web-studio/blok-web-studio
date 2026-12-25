/*
 * Zernio and YouTube with made-up posts, for tests and local work. Everything else goes to the real
 * `fetch`, so the local server can still reach its own database. No request leaves the computer.
 */
const HOUR = 3600e3
const ACCOUNTS = [['instagram', '6b0000000000000000000001', 214], ['tiktok', '6b0000000000000000000002', 388]]

// [hours from now, platform, caption, views, likes, comments, shares, saves, reach, seconds watched]
const POSTS = [
  [-75, 'tiktok', 'This whole 3D shop is smaller than one photo', 4210, 311, 22, 48, 120, 3900, 9.4],
  [-73, 'instagram', 'This whole 3D shop is smaller than one photo', 1890, 142, 9, 31, 88, 1604, 11.2],
  [-52, 'instagram', 'Your Friday orders, without the phone ringing', 640, 31, 4, 6, 9, 588, 10.3],
  [-50, 'tiktok', 'Your Friday orders, without the phone ringing', 1120, 58, 7, 4, 12, 1034, 6.1],
  [-28, 'tiktok', 'Delete your accordion JavaScript', 2980, 260, 41, 77, 301, 2711, 12.8],
  [-26, 'instagram', 'Delete your accordion JavaScript', 1422, 118, 13, 40, 164, 1290, 14.1],
  [-5, 'instagram', 'A cheese sandwich gets a website', 312, 27, 3, 5, 8, 290, 8.8],
  [4, 'tiktok', 'We dare you to send us one thing'],
  [7, 'instagram', 'We dare you to send us one thing'],
  [27, 'tiktok', 'You lost a customer tonight'],
  [30, 'instagram', 'You lost a customer tonight'],
  [51, 'tiktok', 'One line of CSS stops sideways scrolling'],
]
export const fakeId = (i) => `6c${String(i).padStart(22, '0')}`
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export function fakeSocial({ now = () => Date.now(), realFetch = fetch, fail = {} } = {}) {
  const start = Math.floor(now() / HOUR) * HOUR
  const posts = POSTS.map(([hours, platform, content, ...n], i) => ({
    id: fakeId(i), content, at: new Date(start + hours * HOUR).toISOString(), status: hours < 0 ? 'published' : 'scheduled', platform, n,
  }))
  const list = (data) => json({ data, pagination: { hasMore: false } })
  const calls = []

  async function handle(input, init = {}) {
    const url = new URL(input), method = init.method || 'GET'
    if (url.host === 'api.zernio.com') {
      calls.push([method, url.pathname, init.body && JSON.parse(init.body)])
      if (fail.zernio) return json({ message: 'No.' }, fail.zernio)
      const id = url.pathname.split('/')[3]
      if (url.pathname === '/v2/accounts') return list(ACCOUNTS.map(([platform, id, followersCount]) => ({ id, platform, username: 'blok.webdev', followersCount, isActive: true, needsReconnection: false })))
      if (url.pathname === '/v2/metrics/accounts') return list(ACCOUNTS.map(([platform, accountId, followers]) => ({ accountId, platform, metrics: { followers } })))
      if (url.pathname === '/v2/metrics/posts') {
        return list(posts.filter((p) => p.n.length).map((p) => {
          const [views, likes, comments, shares, saves, reach, watch] = p.n
          return { postId: p.id, platform: p.platform, publishedAt: p.at, syncStatus: 'synced', platformPostUrl: `https://example.com/${p.id}?utm_source=x`, metrics: { views, likes, comments, shares, saves, reach, averageWatchTime: watch * 1000 } }
        }))
      }
      const at = posts.findIndex((p) => p.id === id)
      if (id && at < 0) return json({ message: 'Post not found' }, 404)
      if (method === 'DELETE') { posts.splice(at, 1); return json({}) }
      if (method === 'PATCH') {
        // The local server's zone never changes its clocks, so the offset is fixed.
        posts[at].at = new Date(`${JSON.parse(init.body).scheduledFor}+03:00`).toISOString()
        return json({ id })
      }
      return list(posts.map((p) => ({ id: p.id, status: p.status, content: `${p.content}\n\n#webdev #smallbusiness`, scheduledFor: p.at, platforms: [{ platform: p.platform, status: p.status === 'published' ? 'published' : 'pending', scheduledFor: p.at }] })))
    }
    if (url.host === 'www.googleapis.com') {
      if (fail.youtube) return json({}, fail.youtube)
      if (url.pathname.endsWith('/channels')) return json({ items: [{ snippet: { customUrl: '@blok.webdev' }, statistics: { subscriberCount: '57' } }] })
      return json({ items: url.searchParams.get('id').split(',').filter((v) => v.startsWith('test')).map((id, i) => ({ id, snippet: { channelId: 'UCtest' }, statistics: { viewCount: String(890 - i * 260), likeCount: String(41 - i * 9), commentCount: '3' } })) })
    }
    if (url.host === 'www.youtube.com') return new Response('', { status: 403 })
    return realFetch(input, init)
  }
  return Object.assign(handle, { calls, posts })
}
