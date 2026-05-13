import { useState } from "react";
import { useListBusinesses, useDeleteBusiness, useGeneratePosts, getListBusinessesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Building2, Globe, Trash2, Eye, Zap, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const toneColors: Record<string, string> = {
  formal: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  casual: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  professional: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

export default function BusinessesPage() {
  const { data: businesses, isLoading } = useListBusinesses();
  const deleteBusiness = useDeleteBusiness();
  const generatePosts = useGeneratePosts();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  function handleDelete(id: number) {
    deleteBusiness.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBusinessesQueryKey() });
        toast({ title: "Business deleted" });
        setDeleteId(null);
      },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    });
  }

  function handleGenerate(id: number, name: string) {
    generatePosts.mutate({ id }, {
      onSuccess: (result) => {
        toast({ title: `Generated ${result.generated} posts for ${name}` });
      },
      onError: () => toast({ title: "Generation failed", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Businesses</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Manage your business profiles</p>
        </div>
        <Link href="/businesses/new">
          <Button size="sm" data-testid="button-new-business">
            <Plus className="w-4 h-4 mr-1.5" />
            New Business
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : !businesses?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-foreground font-medium">No businesses yet</p>
            <p className="text-muted-foreground text-sm mt-1 mb-4">Create your first business profile to start automating</p>
            <Link href="/businesses/new">
              <Button size="sm">
                <Plus className="w-4 h-4 mr-1.5" />
                Create Business
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {businesses.map((b) => (
            <Card key={b.id} data-testid={`card-business-${b.id}`} className="hover:border-border/80 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground truncate">{b.companyName}</h3>
                      {!b.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                    </div>
                    <p className="text-muted-foreground text-sm">{b.industry}</p>
                    {b.website && (
                      <div className="flex items-center gap-1 mt-1">
                        <Globe className="w-3 h-3 text-muted-foreground/60" />
                        <a href={b.website} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary truncate">
                          {b.website.replace(/^https?:\/\//, "")}
                        </a>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${toneColors[b.brandTone] ?? "bg-muted text-muted-foreground"}`}>
                        {b.brandTone}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                        {b.postFrequency === "every6hours" ? "Every 6h" : b.postFrequency}
                      </span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="w-8 h-8 flex-shrink-0" data-testid={`button-business-menu-${b.id}`}>
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/businesses/${b.id}`}>
                          <Eye className="w-3.5 h-3.5 mr-2" /> View
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleGenerate(b.id, b.companyName)}
                        disabled={generatePosts.isPending}
                        data-testid={`button-generate-${b.id}`}
                      >
                        <Zap className="w-3.5 h-3.5 mr-2" /> Generate Posts
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setDeleteId(b.id)}
                        data-testid={`button-delete-${b.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Business</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete this business and all its posts. This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && handleDelete(deleteId)}
              disabled={deleteBusiness.isPending}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
