import { Badge } from "../../components/ui/VxBadge";
import { Button } from "../../components/ui/VxButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/VxCard";
import { Input } from "../../components/ui/VxInput";
import { Label } from "../../components/ui/VxLabel";
import { Skeleton } from "../../components/ui/VxSkeleton";

export function UIShowcasePage() {
  return (
    <main className="min-h-screen bg-paper px-4 py-8 font-sans text-ink sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <header className="flex flex-col items-start gap-5 border-b-[3px] border-ink pb-8">
          <Badge variant="primary">Phase 1 / UI foundations</Badge>
          <div className="flex flex-col gap-3">
            <h1 className="max-w-4xl text-4xl font-bold leading-none tracking-tight text-balance sm:text-6xl">
              Built for the night out.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-ink/75 sm:text-lg">
              A small set of clear, tactile controls for finding events and
              booking a seat. Keyboard focus and reduced motion are built in.
            </p>
          </div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider">
            VENUX · DESIGN SYSTEM PREVIEW
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card aria-labelledby="actions-heading">
            <CardHeader>
              <CardTitle id="actions-heading">Actions and status</CardTitle>
              <CardDescription>
                One strong primary action, with quieter supporting controls.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4">
                <Button>Find your seats</Button>
                <Button variant="outline">View details</Button>
                <Button variant="primary" disabled>
                  Unavailable
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t-[3px] border-ink pt-4">
                <Badge variant="available">Available</Badge>
                <Badge variant="neutral">General admission</Badge>
              </div>
            </CardContent>
            <CardFooter className="border-t-[3px] border-ink pt-4">
              <span className="font-mono text-sm font-bold">$48.00</span>
              <span className="text-sm text-ink/70">per ticket</span>
            </CardFooter>
          </Card>

          <Card aria-labelledby="fields-heading">
            <CardHeader>
              <CardTitle id="fields-heading">Form controls</CardTitle>
              <CardDescription>
                Labels stay visible and every input has a clear focus ring.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2">
                <Label htmlFor="showcase-email">Email address</Label>
                <Input
                  id="showcase-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                <p className="text-sm leading-relaxed text-ink/70">
                  We&apos;ll use this for your booking confirmation.
                </p>
              </div>
              <div className="flex flex-col gap-3 border-t-[3px] border-ink pt-4">
                <Label>Loading state</Label>
                <Skeleton className="h-12 w-full" />
              </div>
            </CardContent>
          </Card>
        </div>

        <footer className="border-t-[3px] border-ink pt-4 font-mono text-xs uppercase tracking-wide">
          <span>Space Grotesk / Space Mono</span>
          <span className="px-3">·</span>
          <span>4px corners / hard offset shadow</span>
        </footer>
      </div>
    </main>
  );
}
