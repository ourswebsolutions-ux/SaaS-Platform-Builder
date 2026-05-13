import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useListSocialAccounts, useCreateSocialAccount, useDeleteSocialAccount, useListBusinesses, getListSocialAccountsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Link2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PlatformBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const connectSchema = z.object({
  businessId: z.coerce.number().min(1, "Select a business"),
  platform: z.enum(["linkedin", "facebook"]),
  accountName: z.string().min(1, "Account name is required"),
  accountId: z.string().min(1, "Account ID is required"),
  accessToken: z.string().min(1, "Access token is required"),
  pageId: z.string().optional(),
  pageName: z.string().optional(),
});

export default function AccountsPage() {
  const [showConnect, setShowConnect] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: accounts, isLoading } = useListSocialAccounts({});
  const { data: businesses } = useListBusinesses();
  const createAccount = useCreateSocialAccount();
  const deleteAccount = useDeleteSocialAccount();

  const form = useForm<z.infer<typeof connectSchema>>({
    resolver: zodResolver(connectSchema),
    defaultValues: { businessId: 0, platform: "linkedin", accountName: "", accountId: "", accessToken: "", pageId: "", pageName: "" },
  });

  function onSubmit(values: z.infer<typeof connectSchema>) {
    createAccount.mutate({ data: { ...values, pageId: values.pageId || undefined, pageName: values.pageName || undefined } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSocialAccountsQueryKey() });
        toast({ title: "Account connected!" });
        setShowConnect(false);
        form.reset();
      },
      onError: () => toast({ title: "Failed to connect account", variant: "destructive" }),
    });
  }

  function handleDelete(id: number) {
    deleteAccount.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSocialAccountsQueryKey() });
        toast({ title: "Account disconnected" });
        setDeleteId(null);
      },
      onError: () => toast({ title: "Failed to disconnect", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Connected Accounts</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Manage your LinkedIn and Facebook connections</p>
        </div>
        <Button size="sm" onClick={() => setShowConnect(true)} data-testid="button-connect-account">
          <Plus className="w-4 h-4 mr-1.5" />
          Connect Account
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : !accounts?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Link2 className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-foreground font-medium">No accounts connected</p>
            <p className="text-muted-foreground text-sm mt-1 mb-4">Connect LinkedIn or Facebook to start publishing</p>
            <Button size="sm" onClick={() => setShowConnect(true)}>
              <Plus className="w-4 h-4 mr-1.5" />
              Connect Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map(a => (
            <Card key={a.id} data-testid={`account-card-${a.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Link2 className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">{a.accountName}</p>
                      {a.pageName && <p className="text-muted-foreground text-xs">{a.pageName}</p>}
                      <div className="mt-1.5">
                        <PlatformBadge platform={a.platform} />
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteId(a.id)}
                    data-testid={`button-disconnect-${a.id}`}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Connect dialog */}
      <Dialog open={showConnect} onOpenChange={setShowConnect}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Social Account</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="businessId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Business</FormLabel>
                  <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={field.value ? String(field.value) : undefined}>
                    <FormControl>
                      <SelectTrigger data-testid="select-business">
                        <SelectValue placeholder="Select business" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {businesses?.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.companyName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="platform" render={({ field }) => (
                <FormItem>
                  <FormLabel>Platform</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-platform">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="accountName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Account Name</FormLabel>
                  <FormControl><Input placeholder="My LinkedIn Profile" {...field} data-testid="input-account-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="accountId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Account ID</FormLabel>
                  <FormControl><Input placeholder="urn:li:person:ABC123" {...field} data-testid="input-account-id" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="accessToken" render={({ field }) => (
                <FormItem>
                  <FormLabel>Access Token</FormLabel>
                  <FormControl><Input type="password" placeholder="Your API access token" {...field} data-testid="input-access-token" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="pageId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Page ID (optional)</FormLabel>
                    <FormControl><Input placeholder="123456789" {...field} data-testid="input-page-id" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="pageName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Page Name (optional)</FormLabel>
                    <FormControl><Input placeholder="My Page" {...field} data-testid="input-page-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowConnect(false)}>Cancel</Button>
                <Button type="submit" disabled={createAccount.isPending} data-testid="button-submit-account">
                  {createAccount.isPending ? "Connecting..." : "Connect"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Account</AlertDialogTitle>
            <AlertDialogDescription>This will remove the account connection. You can reconnect it later.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && handleDelete(deleteId)}
              disabled={deleteAccount.isPending}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
