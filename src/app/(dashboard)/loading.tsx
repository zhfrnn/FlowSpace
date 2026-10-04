import { Card } from "@/components/ui/card"

export default function DashboardLoading() {
  return (
    <div className="page-section max-md:gap-1 animate-pulse">
      {/* Hero */}
      <div className="h-24 rounded-xl bg-border/50" />

      {/* KPI ×4 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-[104px] p-4 bg-border/50" />
        ))}
      </div>

      {/* Body: main 8 + rail 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="h-56 bg-border/50" />
            <Card className="h-56 bg-border/50" />
          </div>
          <Card className="h-64 bg-border/50" />
          <Card className="h-48 bg-border/50" />
        </div>
        <div className="lg:col-span-4 flex flex-col gap-4">
          <Card className="h-40 bg-border/50" />
          <Card className="h-52 bg-border/50" />
          <Card className="h-36 bg-border/50" />
          <Card className="h-40 bg-border/50" />
        </div>
      </div>
    </div>
  )
}
