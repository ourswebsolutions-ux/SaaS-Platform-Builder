import { useGetDashboardStats, useGetRecentActivity, useGetPostStats } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Building2, FileText, CheckCircle, Clock, AlertCircle, Users, TrendingUp, Plus } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, PlatformBadge } from "@/components/status-badge";

function StatCard({ title, value, icon: Icon, sub }: { title: string; value: string | number; icon: React.ComponentType<{ className?: string }>; sub?: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            {sub && <p className="text-muted-foreground text-xs mt-0.5">{sub}</p>}
          </div>
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Icon className="w-4 h-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity({ query: { limit: 8 } });
  const { data: postStats, isLoading: chartLoading } = useGetPostStats();

  const chartData = (() => {
    if (!postStats) return [];
    const byPlatform: Record<string, Record<string, number>> = {};
    for (const s of postStats) {
      if (!byPlatform[s.platform]) byPlatform[s.platform] = {};
      byPlatform[s.platform][s.status] = s.count;
    }
    return Object.entries(byPlatform).map(([platform, counts]) => ({
      platform: platform.charAt(0).toUpperCase() + platform.slice(1),
      ...counts,
    }));
  })();

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Overview of your social media automation</p>
        </div>
        <Link href="/businesses/new">
          <Button size="sm" data-testid="button-new-business">
            <Plus className="w-4 h-4 mr-1.5" />
            New Business
          </Button>
        </Link>
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard title="Businesses" value={stats?.totalBusinesses ?? 0} icon={Building2} />
          <StatCard title="Published" value={stats?.publishedPosts ?? 0} icon={CheckCircle} sub={`${stats?.successRate ?? 0}% success rate`} />
          <StatCard title="Scheduled" value={stats?.scheduledPosts ?? 0} icon={Clock} />
          <StatCard title="Connected Accounts" value={stats?.connectedAccounts ?? 0} icon={Users} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Post stats chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Posts by Platform
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : chartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center">
                <div className="text-center">
                  <FileText className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-muted-foreground text-sm">No posts yet</p>
                  <p className="text-muted-foreground/60 text-xs mt-0.5">Generate posts from a business profile</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="platform" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Bar dataKey="published" name="Published" fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="scheduled" name="Scheduled" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="draft" name="Draft" fill="hsl(var(--chart-4))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="failed" name="Failed" fill="hsl(var(--chart-5))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : !activity?.length ? (
              <div className="h-48 flex items-center justify-center">
                <div className="text-center">
                  <AlertCircle className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-muted-foreground text-sm">No activity yet</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-48 overflow-y-auto">
                {activity.map((item) => (
                  <div key={item.id} data-testid={`activity-item-${item.id}`} className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/40">
                    <div className="flex-1 min-w-0">
                      <p className="text-foreground text-xs font-medium truncate">{item.message}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        {item.businessName && <span className="text-muted-foreground text-xs">{item.businessName}</span>}
                        <span className="text-muted-foreground/40 text-xs">•</span>
                        <PlatformBadge platform={item.platform} />
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
