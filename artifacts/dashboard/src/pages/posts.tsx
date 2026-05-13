import { useState } from "react";
import { useListPosts, useDeletePost, usePublishPost, useApprovePost, getListPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Trash2, Send, Check, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge, PlatformBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type Status = "all" | "draft" | "scheduled" | "published" | "failed";
type Platform = "all" | "linkedin" | "facebook";

export default function PostsPage() {
  const [statusFilter, setStatusFilter] = useState<Status>("all");
  const [platformFilter, setPlatformFilter] = useState<Platform>("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const queryParams = {
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    limit: 50,
  };

  const { data: posts, isLoading } = useListPosts({ query: queryParams });
  const deletePost = useDeletePost();
  const publishPost = usePublishPost();
  const approvePost = useApprovePost();

  const filtered = posts?.filter(p => platformFilter === "all" || p.platform === platformFilter) ?? [];

  function handleDelete(id: number) {
    deletePost.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey(queryParams) });
        toast({ title: "Post deleted" });
        setDeleteId(null);
      },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    });
  }

  function handlePublish(id: number) {
    publishPost.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey(queryParams) });
        toast({ title: "Post published" });
      },
      onError: () => toast({ title: "Failed to publish", variant: "destructive" }),
    });
  }

  function handleApprove(id: number) {
    approvePost.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey(queryParams) });
        toast({ title: "Post approved and scheduled" });
      },
      onError: () => toast({ title: "Failed to approve", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Posts</h1>
          <p className="text-muted-foreground text-sm mt-0.5">View and manage all your posts</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={platformFilter} onValueChange={(v) => setPlatformFilter(v as Platform)}>
            <SelectTrigger className="w-36 h-8 text-sm" data-testid="select-platform-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Platforms</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
              <SelectItem value="facebook">Facebook</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Status)}>
            <SelectTrigger className="w-36 h-8 text-sm" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : !filtered.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-foreground font-medium">No posts found</p>
            <p className="text-muted-foreground text-sm mt-1">Generate posts from a business profile to see them here</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((post) => (
            <div key={post.id} data-testid={`post-row-${post.id}`} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-foreground text-sm leading-relaxed line-clamp-3">{post.content}</p>
                  {post.hashtags && (
                    <p className="text-primary/70 text-xs mt-1.5 truncate">{post.hashtags}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2.5">
                    <PlatformBadge platform={post.platform} />
                    <StatusBadge status={post.status} />
                    <span className="text-xs text-muted-foreground capitalize">{post.postType?.replace("_", " ")}</span>
                    {post.scheduledAt && (
                      <span className="text-xs text-muted-foreground">
                        Scheduled: {new Date(post.scheduledAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {post.status === "draft" && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                        title="Approve"
                        onClick={() => handleApprove(post.id)}
                        data-testid={`button-approve-${post.id}`}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 text-primary hover:bg-primary/10"
                        title="Publish now"
                        onClick={() => handlePublish(post.id)}
                        data-testid={`button-publish-${post.id}`}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                  {post.status === "scheduled" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 text-primary hover:bg-primary/10"
                      title="Publish now"
                      onClick={() => handlePublish(post.id)}
                      data-testid={`button-publish-now-${post.id}`}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    title="Delete"
                    onClick={() => setDeleteId(post.id)}
                    data-testid={`button-delete-${post.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete this post? This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && handleDelete(deleteId)}
              disabled={deletePost.isPending}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
