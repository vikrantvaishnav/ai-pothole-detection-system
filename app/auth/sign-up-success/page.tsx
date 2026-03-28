import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">
                Your account is ready
              </CardTitle>
              <CardDescription>You can start reporting potholes right away.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Signup now creates your account directly in MongoDB Atlas and
                signs you in immediately.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
