"use client";

import { ArrowRight, Building2, Camera, Check, CreditCard, Eye, EyeOff, ImageOff, Lock, Shield, Trash2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useToast } from "@/components/common/toast";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { UsageProgress } from "@/components/shared/usage-progress";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { clearUserSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { formatDate } from "@/src/lib/customer/formatters";
import { isOwnerPermissionState } from "@/src/lib/customer/permissions";
import { isPaidPlan } from "@/src/lib/customer/plans";
import { useProfile, useRemoveProfilePicture, useUpdateDisplayName, useUploadProfilePicture } from "@/src/hooks/customer/useProfile";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { useChangePassword, useSettings, useUpdateSettings } from "@/src/hooks/customer/useSettings";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { validateProfilePicture } from "@/src/services/customer/profile.service";

export type Tab = "profile" | "security" | "business" | "billing";

const tabs: Array<{ id: Tab; label: string; hint: string; icon: typeof UserRound }> = [
  { id: "profile", label: "Profile", hint: "Your name and photo", icon: UserRound },
  { id: "security", label: "Security", hint: "Password and sign-in", icon: Shield },
  { id: "business", label: "Business", hint: "Shown on your documents", icon: Building2 },
  { id: "billing", label: "Billing", hint: "Plan and usage", icon: CreditCard },
];

const displayNamePattern = /^[A-Za-z\s'-]{1,100}$/;

export function ProfileSettingsTabs({ initialTab = "profile" }: { initialTab?: Tab }) {
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const permissions = useWorkspacePermissions();
  const isOwner = isOwnerPermissionState(permissions.data);
  const visibleTabs = isOwner ? tabs : tabs.filter((tab) => tab.id !== "billing");

  return (
    <div className="grid gap-6">
      <PageHeader title="Settings" description="Your profile, sign-in and the business details on your documents." />
      <div className="grid items-start gap-6 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-8">
        <nav aria-label="Settings sections" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:overflow-visible lg:rounded-xl lg:border lg:border-border lg:bg-card lg:p-1.5">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors lg:w-full",
                  active ? "bg-primary/[0.07] lg:bg-muted" : "hover:bg-muted",
                )}
              >
                {active ? <span className="absolute inset-y-2 left-0 hidden w-[3px] rounded-r-full bg-primary lg:block" aria-hidden="true" /> : null}
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-md transition-colors", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover:bg-card group-hover:text-foreground lg:bg-transparent")}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-sm font-medium", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>{tab.label}</span>
                  <span className="hidden truncate text-xs text-muted-foreground lg:block">{tab.hint}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="min-w-0">
          {activeTab === "profile" ? <ProfileTab isOwner={isOwner} /> : null}
          {activeTab === "security" ? <SecurityTab /> : null}
          {activeTab === "business" ? <BusinessTab /> : null}
          {activeTab === "billing" && isOwner ? <BillingTab /> : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout pieces                                                       */
/* ------------------------------------------------------------------ */

function Section({ title, description, children, footer, className }: { title: string; description?: string; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      <div className="border-b border-border px-5 py-4 sm:px-6">
        <h2 className="text-[15px] font-semibold text-card-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="divide-y divide-border">{children}</div>
      {footer}
    </section>
  );
}

/** One setting: what it is on the left, the control on the right. */
function Row({ label, description, htmlFor, error, children }: { label: string; description?: string; htmlFor?: string; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)] md:gap-8">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">{label}</label>
        {description ? <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p> : null}
      </div>
      <div className="min-w-0 max-w-md">
        {children}
        {error ? <p className="mt-1.5 text-xs text-error" role="alert">{error}</p> : null}
      </div>
    </div>
  );
}

/** Footer that says whether there's anything to save. */
function SaveBar({ dirty, saving, disabled, onSave, onDiscard, label = "Save changes", note }: { dirty: boolean; saving?: boolean; disabled?: boolean; onSave: () => void; onDiscard?: () => void; label?: string; note?: string }) {
  return (
    <div className={cn("flex flex-col-reverse gap-3 border-t px-5 py-3 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between sm:px-6", dirty ? "border-primary/20 bg-primary/[0.05]" : "border-border bg-muted/40")}>
      <p className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
        {dirty ? <><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /><span className="font-medium text-foreground">Unsaved changes</span></> : note ?? <><Check className="size-3.5" />Everything is saved</>}
      </p>
      <div className="flex justify-end gap-2">
        {onDiscard && dirty ? <Button variant="ghost" onClick={onDiscard} disabled={saving}>Discard</Button> : null}
        <Button onClick={onSave} isLoading={saving} disabled={disabled || !dirty}>{label}</Button>
      </div>
    </div>
  );
}

function SectionSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
      <div className="h-56 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

function ProfileTab({ isOwner }: { isOwner: boolean }) {
  const toast = useToast();
  const profile = useProfile();
  const updateName = useUpdateDisplayName();
  const uploadPicture = useUploadProfilePicture();
  const removePicture = useRemoveProfilePicture();
  const [displayName, setDisplayName] = useState("");
  const [touched, setTouched] = useState(false);
  const savedName = profile.data?.displayName ?? "";
  const currentName = touched ? displayName : savedName;
  const initials = (profile.data?.displayName || profile.data?.email || "U").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const nameError = currentName && !displayNamePattern.test(currentName) ? "Use 1-100 letters, spaces, hyphens or apostrophes." : "";
  const dirty = touched && currentName.trim() !== savedName;

  const save = async () => {
    if (!currentName.trim() || !displayNamePattern.test(currentName)) {
      toast("Display name needs correction.", "error");
      return;
    }
    try {
      await updateName.mutateAsync(currentName.trim());
      setTouched(false);
      toast("Profile updated.", "success");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const validationError = validateProfilePicture(file);
    if (validationError) {
      toast(validationError, "error");
      return;
    }
    try {
      await uploadPicture.mutateAsync(file);
      toast("Profile picture updated.", "success");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  const remove = async () => {
    try {
      await removePicture.mutateAsync();
      toast("Profile picture removed.", "success");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  if (profile.isLoading) return <SectionSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState title="Couldn't load your profile" onRetry={() => profile.refetch()} />;

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative shrink-0">
              {profile.data.profilePictureUrl ? (
                <div className="size-16 rounded-full bg-muted bg-cover bg-center ring-1 ring-border" style={{ backgroundImage: `url("${profile.data.profilePictureUrl}")` }} role="img" aria-label="Profile picture" />
              ) : (
                <div className="grid size-16 place-items-center rounded-full bg-primary/10 text-xl font-semibold text-primary ring-1 ring-primary/20" aria-hidden="true">{initials}</div>
              )}
              <label className="absolute -bottom-0.5 -right-0.5 grid size-7 cursor-pointer place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40" title={profile.data.profilePictureUrl ? "Change photo" : "Upload photo"}>
                <Camera className="size-3.5" aria-hidden="true" />
                <span className="sr-only">{profile.data.profilePictureUrl ? "Change photo" : "Upload photo"}</span>
                <input className="sr-only" type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={(event) => void upload(event.target.files?.[0])} />
              </label>
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="truncate text-lg font-semibold text-foreground">{profile.data.displayName || "Your name"}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", isOwner ? "bg-primary/10 text-primary ring-primary/20" : "bg-muted text-muted-foreground ring-border")}>{isOwner ? "Owner" : "Team member"}</span>
              </p>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{profile.data.email}</p>
              <p className="mt-1 text-xs text-muted-foreground">Member since {formatDate(profile.data.createdAt)}</p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm font-medium shadow-[0_1px_1px_rgb(15_23_42/0.04)] transition-colors hover:border-foreground/20 hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
                <Camera className="size-4" aria-hidden="true" />
                {uploadPicture.isPending ? "Uploading…" : profile.data.profilePictureUrl ? "Change photo" : "Upload photo"}
                <input className="sr-only" type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={(event) => void upload(event.target.files?.[0])} />
              </label>
              {profile.data.profilePictureUrl ? <Button type="button" variant="ghost" onClick={remove} isLoading={removePicture.isPending}><Trash2 />Remove</Button> : null}
            </div>
            <p className="text-xs text-muted-foreground">PNG, JPG or WebP. A square image works best.</p>
          </div>
        </div>
      </section>

      <Section
        title="Personal details"
        description="How you appear in the workspace."
        footer={<SaveBar dirty={dirty} saving={updateName.isPending} disabled={Boolean(nameError)} onSave={save} onDiscard={() => setTouched(false)} />}
      >
        <Row label="Display name" description="Shown to your team and in the top bar." htmlFor="settings-display-name" error={nameError}>
          <Input id="settings-display-name" value={currentName} aria-invalid={Boolean(nameError)} onChange={(event) => { setTouched(true); setDisplayName(event.target.value); }} />
        </Row>
        <Row label="Email" description="Used to sign in. It can't be changed here." htmlFor="settings-email">
          <span className="relative block">
            <Input id="settings-email" type="email" value={profile.data.email} disabled className="pr-9" />
            <Lock className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          </span>
        </Row>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Security                                                            */
/* ------------------------------------------------------------------ */

function PasswordInput({ id, ...props }: InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input id={id} {...props} type={visible ? "text" : "password"} className="pr-10" />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-controls={id}
        className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

const STRENGTH = [
  { label: "Too weak", tone: "bg-error", text: "text-error" },
  { label: "Weak", tone: "bg-error", text: "text-error" },
  { label: "Fair", tone: "bg-warning", text: "text-warning" },
  { label: "Good", tone: "bg-primary", text: "text-primary" },
  { label: "Strong", tone: "bg-success", text: "text-success" },
];

function SecurityTab() {
  const router = useRouter();
  const toast = useToast();
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const checks = [
    { label: "8 or more characters", valid: newPassword.length >= 8 },
    { label: "A letter", valid: /[A-Za-z]/.test(newPassword) },
    { label: "A number", valid: /[0-9]/.test(newPassword) },
    { label: "A symbol", valid: /[^A-Za-z0-9]/.test(newPassword) },
  ];
  const score = checks.filter((item) => item.valid).length;
  const strength = STRENGTH[score];
  const confirmError = confirmNewPassword && newPassword !== confirmNewPassword ? "Passwords don't match." : "";
  const matches = Boolean(confirmNewPassword) && newPassword === confirmNewPassword;
  const valid = currentPassword.length > 0 && checks.every((item) => item.valid) && newPassword === confirmNewPassword;
  const dirty = Boolean(currentPassword || newPassword || confirmNewPassword);

  const save = async () => {
    if (!valid) {
      toast("Password needs correction.", "error");
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      clearUserSession();
      toast("Password changed. Please log in again.", "success");
      router.replace("/login");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  const reset = () => { setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword(""); };

  return (
    <Section
      title="Change password"
      description="After changing it you'll be signed out and asked to sign in again."
      footer={<SaveBar dirty={dirty} saving={changePassword.isPending} disabled={!valid} onSave={save} onDiscard={reset} label="Update password" note="Your password hasn't been changed." />}
    >
      <Row label="Current password" description="To confirm it's really you." htmlFor="settings-current-password">
        <PasswordInput id="settings-current-password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
      </Row>
      <Row label="New password" description="Use something you don't use on other sites." htmlFor="settings-new-password">
        <PasswordInput id="settings-new-password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        <div className="mt-3" aria-live="polite">
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className={cn("h-1 flex-1 rounded-full transition-colors duration-300", newPassword && score >= step ? strength.tone : "bg-muted")} />
            ))}
          </div>
          {newPassword ? <p className={cn("mt-1.5 text-xs font-medium", strength.text)}>{strength.label}</p> : null}
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs" aria-label="Password requirements">
          {checks.map((item) => (
            <li key={item.label} className={cn("flex items-center gap-1.5 transition-colors", item.valid ? "text-success" : "text-muted-foreground")}>
              <span className={cn("grid size-3.5 place-items-center rounded-full border transition-colors", item.valid ? "border-success bg-success text-white" : "border-input")}>
                {item.valid ? <Check className="size-2.5" strokeWidth={3} /> : null}
              </span>
              {item.label}
            </li>
          ))}
        </ul>
      </Row>
      <Row label="Confirm new password" description="Type the new password again." htmlFor="settings-confirm-password" error={confirmError}>
        <PasswordInput id="settings-confirm-password" autoComplete="new-password" aria-invalid={Boolean(confirmError)} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} />
        {matches ? <p className="mt-1.5 flex items-center gap-1.5 text-xs text-success"><Check className="size-3.5" />Passwords match</p> : null}
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Business                                                            */
/* ------------------------------------------------------------------ */

function currencySymbol(code: string) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: code }).formatToParts(0).find((part) => part.type === "currency")?.value ?? code;
  } catch {
    return code;
  }
}

function LogoPreview({ url, name, size = "md" }: { url: string; name: string; size?: "sm" | "md" }) {
  const [failedUrl, setFailedUrl] = useState("");
  const box = size === "sm" ? "size-10 rounded-lg text-sm" : "size-14 rounded-xl text-lg";
  const initials = name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "B";
  if (url && failedUrl !== url) {
    return (
      <span className={cn("grid shrink-0 place-items-center overflow-hidden border border-border bg-card", box)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the logo is any URL the user types, so it can't go through next/image */}
        <img src={url} alt="" className="size-full object-contain p-1" onError={() => setFailedUrl(url)} />
      </span>
    );
  }
  return (
    <span className={cn("grid shrink-0 place-items-center bg-primary/10 font-semibold text-primary", box)} title={url ? "This image couldn't be loaded" : undefined}>
      {url ? <ImageOff className="size-4" /> : initials}
    </span>
  );
}

function BusinessTab() {
  const toast = useToast();
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const [form, setForm] = useState<Partial<{ businessName: string; logoUrl: string; baseCurrency: string; defaultTaxRate: number }>>({});
  const values = {
    businessName: form.businessName ?? settings.data?.businessName ?? "",
    logoUrl: form.logoUrl ?? settings.data?.logoUrl ?? "",
    baseCurrency: form.baseCurrency ?? settings.data?.baseCurrency ?? "USD",
    defaultTaxRate: form.defaultTaxRate ?? settings.data?.defaultTaxRate ?? 0,
  };
  const dirty = Object.keys(form).length > 0;
  const symbol = currencySymbol(values.baseCurrency);
  const sample = 100;
  const sampleTax = (sample * (Number.isFinite(values.defaultTaxRate) ? values.defaultTaxRate : 0)) / 100;
  const money = (amount: number) => `${symbol}${amount.toFixed(2)}`;

  const save = async () => {
    try {
      await updateSettings.mutateAsync(values);
      setForm({});
      toast("Business settings saved.", "success");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  if (settings.isLoading) return <SectionSkeleton />;
  if (settings.isError) return <ErrorState title="Couldn't load business settings" onRetry={() => settings.refetch()} />;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <Section
        title="Business details"
        description="Printed on your invoices and quotations, and used as defaults for new ones."
        footer={<SaveBar dirty={dirty} saving={updateSettings.isPending} onSave={save} onDiscard={() => setForm({})} />}
      >
        <Row label="Business name" description="The name your clients see at the top of every document." htmlFor="settings-business-name">
          <Input id="settings-business-name" value={values.businessName} placeholder="Your business name" onChange={(event) => setForm((current) => ({ ...current, businessName: event.target.value }))} />
        </Row>
        <Row label="Logo" description="Paste a link to your logo image. PNG or SVG on a transparent background looks best." htmlFor="settings-logo">
          <div className="flex items-center gap-3">
            <LogoPreview url={values.logoUrl} name={values.businessName} size="sm" />
            <Input id="settings-logo" placeholder="https://example.com/logo.png" value={values.logoUrl} onChange={(event) => setForm((current) => ({ ...current, logoUrl: event.target.value }))} />
          </div>
        </Row>
        <Row label="Default currency" description="New invoices and quotations start in this currency. You can change it per document." htmlFor="settings-currency">
          <Select id="settings-currency" value={values.baseCurrency} onChange={(event) => setForm((current) => ({ ...current, baseCurrency: event.target.value }))}>
            {Array.from(new Set(["USD", "EUR", "GBP", "PKR", values.baseCurrency].filter(Boolean))).map((code) => <option key={code} value={code}>{currencySymbol(code) === code ? code : `${code} (${currencySymbol(code)})`}</option>)}
          </Select>
        </Row>
        <Row label="Default tax rate" description="Added to each new line item. You can change it per line." htmlFor="settings-tax">
          <span className="relative block max-w-40">
            <Input id="settings-tax" className="tabular pr-9" type="number" min="0" max="100" step="0.01" value={values.defaultTaxRate} onChange={(event) => setForm((current) => ({ ...current, defaultTaxRate: Number(event.target.value) }))} />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
          </span>
        </Row>
      </Section>

      <aside aria-label="Preview" className="overflow-hidden rounded-xl border border-border bg-card xl:sticky xl:top-20">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <p className="text-sm font-medium text-foreground">Preview</p>
          <span className="text-xs text-muted-foreground">How new documents start</span>
        </div>
        <div className="p-5">
          <div className="rounded-lg border border-border bg-background p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <LogoPreview url={values.logoUrl} name={values.businessName} />
                <p className="truncate text-sm font-semibold text-foreground">{values.businessName || "Your business name"}</p>
              </div>
              <p className="text-sm font-semibold text-primary">Invoice</p>
            </div>
            <div className="tabular mt-5 grid gap-1.5 border-t border-border pt-3 text-xs">
              <div className="flex justify-between text-muted-foreground"><span>Example line</span><span>{money(sample)}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>Tax ({values.defaultTaxRate || 0}%)</span><span>{money(sampleTax)}</span></div>
              <div className="mt-1 flex justify-between border-t border-border pt-2 text-sm font-semibold text-foreground"><span>Total</span><span>{money(sample + sampleTax)}</span></div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">The example amount only shows how currency and tax apply. It isn&apos;t saved anywhere.</p>
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Billing                                                             */
/* ------------------------------------------------------------------ */

function BillingTab() {
  const subscription = useSubscription();
  const usage = subscription.data?.usage;
  const current = subscription.data?.subscription;
  const paid = isPaidPlan(current?.planType);

  if (subscription.isLoading) return <SectionSkeleton />;
  if (subscription.isError || !current || !usage) return <ErrorState title="Couldn't load billing details" onRetry={() => subscription.refetch()} />;

  return (
    <div className="grid gap-6">
      <section className="relative overflow-hidden rounded-xl bg-sidebar p-5 text-sidebar-foreground sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-[#2ed3bf]/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs text-sidebar-muted">Current plan</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-semibold text-white">
              {paid ? "Paid" : "Free"}
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", paid ? "bg-[#2ed3bf]/15 text-[#5fe3d2]" : "bg-white/10 text-sidebar-foreground")}>{current.status.charAt(0) + current.status.slice(1).toLowerCase().replace(/_/g, " ")}</span>
            </p>
            <p className="mt-1 text-sm text-sidebar-muted">
              {paid ? current.renewalDate ? `Renews on ${formatDate(current.renewalDate)}.` : "Unlimited invoices and AI drafts." : "Upgrade for unlimited invoices, payment links and team members."}
            </p>
          </div>
          <Button asChild href="/app/subscription" className={paid ? "bg-white/10 text-white hover:bg-white/15" : "bg-[#2ed3bf] text-[#0c2f2c] hover:bg-[#5fe3d2]"}>
            {paid ? "Manage subscription" : "View plans"}<ArrowRight />
          </Button>
        </div>
      </section>

      <Section title="Usage" description={paid ? "Your plan has no limits. These are your totals so far." : "Free plan limits count everything you've created since you joined."}>
        <div className="grid gap-5 px-5 py-5 sm:px-6">
          <UsageProgress label="Invoices" used={current.lifetimeInvoiceCount} limit={paid ? null : current.freeInvoiceLimit} scope="lifetime" />
          <UsageProgress label="AI drafts" used={current.lifetimeAiGenerationCount} limit={paid ? null : current.freeAiLimit} scope="lifetime" />
        </div>
      </Section>
    </div>
  );
}
