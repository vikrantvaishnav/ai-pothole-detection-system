import { listPotholeDocuments } from '@/lib/atlas/database'
import { NextRequest, NextResponse } from 'next/server'
import {
  normalizePotholeList,
  sortPotholesByPriority,
} from '@/lib/potholes'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const limit = parseInt(searchParams.get('limit') || '10')
  const data = await listPotholeDocuments()

  return NextResponse.json(
    sortPotholesByPriority(normalizePotholeList(data)).slice(0, limit),
  )
}
