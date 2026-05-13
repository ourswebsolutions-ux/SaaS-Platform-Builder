import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateBusiness, getListBusinessesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, ArrowRight, Building2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const step1Schema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  website: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  logoUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  industry: z.string().min(1, "Industry is required"),
});

const step2Schema = z.object({
  brandTone: z.enum(["formal", "casual", "professional"]),
  postTypes: z.array(z.string()).min(1, "Select at least one post type"),
});

const step3Schema = z.object({
  postFrequency: z.enum(["every6hours", "daily", "weekly", "custom"]),
  customFrequencyHours: z.coerce.number().optional(),
});

const POST_TYPES = [
  { value: "hiring", label: "Hiring Posts" },
  { value: "service_promotion", label: "Service Promotion" },
  { value: "offer", label: "Offers / Discounts" },
  { value: "educational", label: "Educational Content" },
  { value: "testimonial", label: "Testimonials" },
];

const INDUSTRIES = [
  "Technology", "Healthcare", "Finance", "Retail", "Education",
  "Real Estate", "Marketing", "Consulting", "Manufacturing", "Other",
];

const STEPS = ["Company Info", "Brand & Content", "Scheduling"];

export default function BusinessNewPage() {
  const [step, setStep] = useState(0);
  const [step1Data, setStep1Data] = useState<z.infer<typeof step1Schema> | null>(null);
  const [step2Data, setStep2Data] = useState<z.infer<typeof step2Schema> | null>(null);
  const createBusiness = useCreateBusiness();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form1 = useForm<z.infer<typeof step1Schema>>({
    resolver: zodResolver(step1Schema),
    defaultValues: { companyName: "", website: "", email: "", phone: "", logoUrl: "", industry: "" },
  });

  const form2 = useForm<z.infer<typeof step2Schema>>({
    resolver: zodResolver(step2Schema),
    defaultValues: { brandTone: "professional", postTypes: [] },
  });

  const form3 = useForm<z.infer<typeof step3Schema>>({
    resolver: zodResolver(step3Schema),
    defaultValues: { postFrequency: "daily" },
  });

  function onStep1(values: z.infer<typeof step1Schema>) {
    setStep1Data(values);
    setStep(1);
  }

  function onStep2(values: z.infer<typeof step2Schema>) {
    setStep2Data(values);
    setStep(2);
  }

  function onStep3(values: z.infer<typeof step3Schema>) {
    if (!step1Data || !step2Data) return;
    const payload = {
      ...step1Data,
      ...step2Data,
      ...values,
      website: step1Data.website || undefined,
      email: step1Data.email || undefined,
      phone: step1Data.phone || undefined,
      logoUrl: step1Data.logoUrl || undefined,
      customFrequencyHours: values.postFrequency === "custom" ? values.customFrequencyHours : undefined,
    };
    createBusiness.mutate({ data: payload }, {
      onSuccess: (biz) => {
        queryClient.invalidateQueries({ queryKey: getListBusinessesQueryKey() });
        toast({ title: `${biz.companyName} created!` });
        setLocation(`/businesses/${biz.id}`);
      },
      onError: () => toast({ title: "Failed to create business", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => step === 0 ? setLocation("/businesses") : setStep(s => s - 1)} className="w-8 h-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-xl font-semibold text-foreground">New Business</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Step {step + 1} of {STEPS.length}</p>
        </div>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={cn(
              "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
              i < step ? "bg-primary text-primary-foreground" :
              i === step ? "bg-primary text-primary-foreground" :
              "bg-muted text-muted-foreground"
            )}>
              {i < step ? <Check className="w-3 h-3" /> : i + 1}
            </div>
            <span className={cn("text-sm", i === step ? "text-foreground font-medium" : "text-muted-foreground")}>{label}</span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-border mx-1" />}
          </div>
        ))}
      </div>

      {/* Step 1 */}
      {step === 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="w-4 h-4" /> Company Information</CardTitle></CardHeader>
          <CardContent>
            <Form {...form1}>
              <form onSubmit={form1.handleSubmit(onStep1)} className="space-y-4">
                <FormField control={form1.control} name="companyName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name *</FormLabel>
                    <FormControl><Input placeholder="Acme Inc." {...field} data-testid="input-company-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form1.control} name="website" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl><Input placeholder="https://example.com" {...field} data-testid="input-website" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form1.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl><Input placeholder="contact@example.com" {...field} data-testid="input-email" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form1.control} name="phone" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl><Input placeholder="+1 555 000 0000" {...field} data-testid="input-phone" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form1.control} name="logoUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo URL</FormLabel>
                      <FormControl><Input placeholder="https://..." {...field} data-testid="input-logo-url" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form1.control} name="industry" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-industry">
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-end pt-2">
                  <Button type="submit" data-testid="button-next-step1">
                    Continue <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Step 2 */}
      {step === 1 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Brand & Content Settings</CardTitle></CardHeader>
          <CardContent>
            <Form {...form2}>
              <form onSubmit={form2.handleSubmit(onStep2)} className="space-y-5">
                <FormField control={form2.control} name="brandTone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand Tone</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-brand-tone">
                          <SelectValue placeholder="Select tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="formal">Formal</SelectItem>
                        <SelectItem value="casual">Casual</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form2.control} name="postTypes" render={() => (
                  <FormItem>
                    <FormLabel>Post Types</FormLabel>
                    <div className="grid grid-cols-1 gap-2 mt-1.5">
                      {POST_TYPES.map(pt => (
                        <FormField key={pt.value} control={form2.control} name="postTypes" render={({ field }) => (
                          <FormItem className="flex items-center gap-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(pt.value)}
                                onCheckedChange={(checked) => {
                                  const vals = field.value ?? [];
                                  field.onChange(checked ? [...vals, pt.value] : vals.filter(v => v !== pt.value));
                                }}
                                data-testid={`checkbox-${pt.value}`}
                              />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">{pt.label}</FormLabel>
                          </FormItem>
                        )} />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-end pt-2">
                  <Button type="submit" data-testid="button-next-step2">
                    Continue <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Step 3 */}
      {step === 2 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Posting Schedule</CardTitle></CardHeader>
          <CardContent>
            <Form {...form3}>
              <form onSubmit={form3.handleSubmit(onStep3)} className="space-y-4">
                <FormField control={form3.control} name="postFrequency" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posting Frequency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-frequency">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="every6hours">Every 6 hours</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                {form3.watch("postFrequency") === "custom" && (
                  <FormField control={form3.control} name="customFrequencyHours" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Every X hours</FormLabel>
                      <FormControl><Input type="number" min={1} placeholder="12" {...field} data-testid="input-custom-hours" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                )}
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={createBusiness.isPending} data-testid="button-submit-business">
                    {createBusiness.isPending ? "Creating..." : "Create Business"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
