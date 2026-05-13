import { useParams, useLocation } from "wouter";
import { useGetBusiness, useListSocialAccounts, useListPosts, useGeneratePosts, useDeleteSocialAccount, getListPostsQueryKey, getListSocialAccountsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Zap, Link2, FileText, Globe, Mail, Phone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, PlatformBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";

export default function BusinessDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: business, isLoading: bizLoading } = useGetBusiness(id, { query: { enabled: !!id } });
  const { data: accounts, isLoading: accLoading } = useListSocialAccounts({ query: { businessId: id } });
  const { data: posts, isLoading: postsLoading } = useListPosts({ query: { businessId: id, limit: 10 } });
  const generatePosts = useGeneratePosts();
  const deleteSocialAccount = useDeleteSocialAccount();

  function handleGenerate() {
    if (!business) return;
    generatePosts.mutate({ id }, {
      onSuccess: (result) => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey({ businessId: id }) });
        toast({ title: `Generated ${result.generated} posts` });
      },
      onError: () => toast({ title: "Generation failed", variant: "destructive" }),
    });
  }

  function handleDeleteAccount(accountId: number) {
    deleteSocialAccount.mutate({ id: accountId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSocialAccountsQueryKey({ businessId: id }) });
        toast({ title: "Account disconnected" });
      },
      onError: () => toast({ title: "Failed to disconnect", variant: "destructive" }),
    });
  }

  if (bizLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Business not found</p>
        <Button variant="ghost" onClick={() => setLocation("/businesses")} className="mt-3">Back to Businesses</Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/businesses")} className="w-8 h-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold text-foreground">{business.companyName}</h1>
          <p className="text-muted-foreground text-sm">{business.industry}</p>
        </div>
        <Button
          size="sm"
          onClick={handleGenerate}
          disabled={generatePosts.isPending}
          data-testid="button-generate-posts"
        >
          <Zap className="w-4 h-4 mr-1.5" />
          {generatePosts.isPending ? "Generating..." : "Generate Posts"}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Business Info */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Business Info</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {business.website && (
              <div className="flex items-start gap-2">
                <Globe className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <a href={business.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline break-all">
                  {business.website.replace(/^https?:\/\//, "")}
                </a>
              </div>
            )}
            {business.email && (
              <div className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <span className="text-sm text-foreground">{business.email}</span>
              </div>
            )}
            {business.phone && (
              <div className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <span className="text-sm text-foreground">{business.phone}</span>
              </div>
            )}
            <div className="pt-2 border-t border-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Tone</span>
                <span className="text-xs font-medium capitalize">{business.brandTone}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Frequency</span>
                <span className="text-xs font-medium">
                  {business.postFrequency === "every6hours" ? "Every 6h" : business.postFrequency}
                </span>
              </div>
            </div>
            {business.postTypes?.length > 0 && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground mb-2">Post Types</p>
                <div className="flex flex-wrap gap-1.5">
                  {business.postTypes.map(t => (
                    <span key={t} className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-muted-foreground text-xs capitalize">
                      {t.replace("_", " ")}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-5">
          {/* Connected Accounts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Link2 className="w-4 h-4" /> Connected Accounts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {accLoading ? <Skeleton className="h-16" /> : !accounts?.length ? (
                <p className="text-muted-foreground text-sm">No accounts connected. <a href="/accounts" className="text-primary hover:underline">Connect one</a></p>
              ) : (
                <div className="space-y-2">
                  {accounts.map(a => (
                    <div key={a.id} data-testid={`account-${a.id}`} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                      <div className="flex items-center gap-2.5">
                        <PlatformBadge platform={a.platform} />
                        <div>
                          <p className="text-sm font-medium text-foreground">{a.accountName}</p>
                          {a.pageName && <p className="text-xs text-muted-foreground">{a.pageName}</p>}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteAccount(a.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Posts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileText className="w-4 h-4" /> Recent Posts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {postsLoading ? <Skeleton className="h-24" /> : !posts?.length ? (
                <div className="text-center py-6">
                  <p className="text-muted-foreground text-sm">No posts yet</p>
                  <Button size="sm" variant="outline" className="mt-3" onClick={handleGenerate} disabled={generatePosts.isPending}>
                    <Zap className="w-3.5 h-3.5 mr-1.5" /> Generate Posts
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {posts.map(post => (
                    <div key={post.id} data-testid={`post-${post.id}`} className="p-3 rounded-lg border border-border/60 bg-card">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm text-foreground line-clamp-2">{post.content}</p>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <StatusBadge status={post.status} />
                          <PlatformBadge platform={post.platform} />
                        </div>
                      </div>
                      {post.hashtags && <p className="text-xs text-primary/70 mt-1.5">{post.hashtags}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
