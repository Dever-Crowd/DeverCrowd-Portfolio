"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_HERO_STATS,
  useHeroStats,
  useUpdateHeroStats,
  type HeroStats,
} from "@/hooks/useStats";

const STAT_FIELDS: Array<{
  key: keyof HeroStats;
  label: string;
  hint: string;
}> = [
  { key: "projects", label: "Projects", hint: "Displayed as + Projects" },
  { key: "customers", label: "Customers", hint: "Displayed as + Customers" },
  { key: "yrsExp", label: "Yrs Exp.", hint: "Displayed as + Yrs Exp." },
  { key: "industries", label: "Industries", hint: "Displayed as + Industries" },
];

export default function AdminHeroStatsPage() {
  const { data: stats } = useHeroStats();
  const updateStats = useUpdateHeroStats();

  const [form, setForm] = useState<HeroStats>(DEFAULT_HERO_STATS);

  useEffect(() => {
    if (stats) {
      setForm(stats);
    }
  }, [stats]);

  const handleNumberChange = (key: keyof HeroStats, raw: string) => {
    const parsed = raw === "" ? 0 : Math.max(0, Math.floor(Number(raw) || 0));
    setForm((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateStats.mutate(form);
  };

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <AdminPageHeader
        title="Hero stats"
        description="Control the counter numbers shown in the homepage hero section."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Counter values</CardTitle>
            <CardDescription>
              Updates apply immediately on the homepage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {STAT_FIELDS.map(({ key, label, hint }) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      name={key}
                      type="number"
                      min={0}
                      max={1000000}
                      step={1}
                      value={form[key]}
                      onChange={(e) => handleNumberChange(key, e.target.value)}
                      required
                    />
                    <p className="text-xs text-muted-foreground">{hint}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={updateStats.isPending}
                  className="min-w-[140px] gap-2"
                >
                  {updateStats.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {updateStats.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Live preview</CardTitle>
            <CardDescription>
              How the counters appear in the homepage hero.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STAT_FIELDS.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex flex-col items-center justify-center gap-1 rounded-full border border-border bg-card p-4"
                >
                  <div className="flex items-end gap-0.5 leading-none">
                    <span className="text-2xl font-bold text-primary">
                      {form[key].toLocaleString()}
                    </span>
                    <span className="mb-1 text-xs font-semibold text-secondary">
                      +
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
