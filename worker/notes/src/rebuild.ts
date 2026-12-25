/** Asks GitHub to re-run the deploy workflow so the static page picks up the change. */
export async function dispatchDeploy(
  fetchFn: typeof fetch,
  token: string,
  repo = 'thirstypig/minmeychang',
): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetchFn(`https://api.github.com/repos/${repo}/actions/workflows/deploy.yml/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'minmeychang-notes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    })
    if (!res.ok) console.error(`notes: deploy dispatch failed (${res.status})`)
    return { ok: res.ok, status: res.status }
  } catch (e) {
    console.error(`notes: deploy dispatch error (${e instanceof Error ? e.message : String(e)})`)
    return { ok: false, status: 0 }
  }
}
