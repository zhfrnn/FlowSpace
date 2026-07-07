import { Card } from "@/components/ui/card"

export default function DashboardLoading() {
  return (
    <div className="page-section max-md:gap-4 animate-pulse">
      <div className="h-32 rounded-xl bg-border/50" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-24 p-4 bg-border/50" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card className="h-64 bg-border/50" />
        </div>
        <div className="lg:col-span-4">
          <Card className="h-64 bg-border/50" />
        </div>
      </div>
    </div>
  )
}
