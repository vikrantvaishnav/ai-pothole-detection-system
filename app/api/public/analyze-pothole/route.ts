import { NextResponse } from 'next/server'
import {
  analyzePotholePhoto,
  PotholeAnalysisError,
} from '@/lib/ai/pothole-analysis'

export const runtime = 'nodejs'

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const photo = formData.get('photo')

    if (!(photo instanceof File) || photo.size === 0) {
      return NextResponse.json(
        { error: 'Upload a road photo before running pothole detection.' },
        { status: 400 },
      )
    }

    if (!photo.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Only image uploads are supported for pothole detection.' },
        { status: 400 },
      )
    }

    if (photo.size > MAX_PHOTO_SIZE_BYTES) {
      return NextResponse.json(
        {
          error:
            'The uploaded image is too large for pothole detection. Please use an image under 10 MB.',
        },
        { status: 400 },
      )
    }

    const analysis = await analyzePotholePhoto(photo)

    return NextResponse.json({
      success: true,
      analysis,
    })
  } catch (error) {
    if (error instanceof PotholeAnalysisError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      )
    }

    console.error('Pothole analysis error:', error)

    return NextResponse.json(
      {
        error:
          'Something went wrong while analyzing the photo. Please try again.',
      },
      { status: 500 },
    )
  }
}
