import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default async function Home() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold">
            🚨 PotholeFix Pro
          </div>
          <div className="flex gap-4">
            <Link href="/public">
              <Button variant="outline">Public Dashboard</Button>
            </Link>
            <Link href="/admin-login">
              <Button variant="outline">Admin Login</Button>
            </Link>
            {user ? (
              <form action="/auth/sign-out" method="post">
                <Button variant="outline">Sign Out</Button>
              </form>
            ) : (
              <>
                <Link href="/auth/login">
                  <Button variant="outline">Sign In</Button>
                </Link>
                <Link href="/auth/sign-up">
                  <Button>Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center space-y-6">
          <h1 className="text-5xl md:text-6xl font-bold text-pretty">
            Report Potholes,{' '}
            <span className="text-primary">Fix Roads</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            PotholeFix Pro is a comprehensive platform for reporting,
            tracking, and resolving road hazards in your community.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/public/report">
              <Button size="lg" className="bg-orange-600 hover:bg-orange-700">
                Report a Pothole Now
              </Button>
            </Link>
            {!user && (
              <>
                <Link href="/auth/sign-up">
                  <Button size="lg">Create Account</Button>
                </Link>
                <Link href="/auth/login">
                  <Button size="lg" variant="outline">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-card border-t py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            Key Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: '📍',
                title: 'GPS Reporting',
                description:
                  'Report potholes with precise GPS coordinates',
              },
              {
                icon: '🗺️',
                title: 'Interactive Map',
                description:
                  'Visualize all potholes on an interactive map',
              },
              {
                icon: '📊',
                title: 'Analytics Dashboard',
                description:
                  'Get insights with detailed statistics and reports',
              },
              {
                icon: '🔄',
                title: 'Status Tracking',
                description:
                  'Track the progress of each pothole repair',
              },
              {
                icon: '📸',
                title: 'Image Support',
                description:
                  'Attach images to document the damage',
              },
              {
                icon: '⭐',
                title: 'Priority Scoring',
                description:
                  'Automatic prioritization based on severity',
              },
              {
                icon: '👥',
                title: 'Community Reports',
                description:
                  'Crowdsource road hazard information',
              },
              {
                icon: '📝',
                title: 'Detailed Updates',
                description:
                  'Track all updates and changes to each report',
              },
              {
                icon: '🔐',
                title: 'Secure Access',
                description:
                  'Protected accounts with Supabase authentication',
              },
              {
                icon: '🎯',
                title: 'Severity Levels',
                description:
                  'Classify damage as low, medium, or high',
              },
              {
                icon: '⚡',
                title: 'Real-time Data',
                description:
                  'Always up-to-date information across all reports',
              },
              {
                icon: '📱',
                title: 'Responsive Design',
                description:
                  'Works seamlessly on mobile and desktop',
              },
            ].map((feature, idx) => (
              <Card key={idx} className="p-6">
                <div className="text-4xl mb-3">{feature.icon}</div>
                <h3 className="font-bold text-lg mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <Card className="p-12 bg-primary text-primary-foreground text-center">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Make a Difference?
          </h2>
          <p className="text-lg mb-6 opacity-90">
            Join thousands of users reporting and fixing road hazards
            in their communities.
          </p>
          {!user && (
            <Link href="/auth/sign-up">
              <Button
                size="lg"
                variant="secondary"
              >
                Start Reporting Now
              </Button>
            </Link>
          )}
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-muted-foreground">
          <p>
            © 2024 PotholeFix Pro. Making roads safer together.
          </p>
        </div>
      </footer>
    </div>
  )
}
