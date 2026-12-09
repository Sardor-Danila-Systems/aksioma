import type { NextRequest } from 'next/server'
import { staffOf } from '@/server/auth'
import { json } from '@/server/http'
import { groupDetail } from '@/server/views'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!staffOf(req)) return json({ error: 'auth' }, 401)
  const { id } = await ctx.params
  const detail = groupDetail(id)
  return detail ? json(detail) : json({ error: 'group_not_found' }, 404)
}
