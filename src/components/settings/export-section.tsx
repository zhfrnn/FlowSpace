"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { exportToJSON, exportToCSV } from "@/lib/export"
import { createClient } from "@/lib/supabase/client"

export function ExportSection() {
  async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user
  }

  async function exportTable(table: "tasks" | "notes" | "habits", format: "json" | "csv") {
    const user = await getUser()
    if (!user) return
    const supabase = createClient()
    const { data } = await supabase.from(table).select("*").eq("user_id", user.id)
    if (!data) return
    const name = `flowspace-${table}`
    if (format === "csv") exportToCSV(data, name)
    else exportToJSON(data, name)
  }

  return (
    <div className="rounded-xl bg-card border border-border px-5 py-5 max-w-lg">
      <h2 className="text-sm font-semibold text-text mb-1">Export Data</h2>
      <p className="text-xs text-text-secondary mb-4">Download your data as JSON or CSV files.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="gap-2" onClick={() => exportTable("tasks", "json")}>
          <Download className="w-4 h-4" /> Tasks
        </Button>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => exportTable("tasks", "csv")}>
          <Download className="w-4 h-4" /> Tasks (CSV)
        </Button>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => exportTable("notes", "json")}>
          <Download className="w-4 h-4" /> Notes
        </Button>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => exportTable("habits", "json")}>
          <Download className="w-4 h-4" /> Habits
        </Button>
      </div>
    </div>
  )
}
