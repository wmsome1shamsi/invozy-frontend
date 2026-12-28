"use client";

import { BarChart3, Check, Clipboard, Eye, FileText, Lock, Mail, MailPlus, Minus, Pencil, ReceiptText, RefreshCw, Settings2, UserMinus, Wallet, X, Zap, type LucideIcon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useId, useMemo, useState } from "react";
import { useToast } from "@/components/common/toast";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { getStoredUserInfo } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { handleRadioGroupKeys } from "@/src/lib/a11y";
import { getCustomerApiErrorCode, getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { formatDate } from "@/src/lib/customer/formatters";
import { isPaidPlan } from "@/src/lib/customer/plans";
import { subscriptionService } from "@/src/services/customer/subscription.service";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { useCancelTeamInvite, useCreateTeamInvite, usePendingTeamInvites, useRemoveTeamMember, useTeamMembers, useUpdateMemberPermissions } from "@/src/hooks/customer/useTeam";
import { useHydrated } from "@/src/hooks/useHydrated";
import type { PermissionKey, TeamInvite, TeamMember } from "@/src/types/customer";

/* ------------------------------------------------------------------ */
/* Access model                                                        */
/* Each area of the workspace gets one level. Every level says, in     */
/* plain words, what the person will be able to do.                    */
/* ------------------------------------------------------------------ */

type Level = "none" | "view" | "manage";

type Area = {
  key: string;
  label: string;
  icon: LucideIcon;
  view?: PermissionKey;
  manage?: PermissionKey;
  /** What the person can do at each level this area offers. */
  says: Partial<Record<Level, string>>;
  /** Why a level isn't offered for this area. */
  unavailable?: Partial<Record<Level, string>>;
};

const AREAS: Area[] = [
  {
    key: "invoices", label: "Invoices", icon: FileText, view: "invoices.view", manage: "invoices.manage",
    says: { none: "Invoices are hidden from them.", view: "Can open invoices and download PDFs.", manage: "Can create, edit and send invoices, and record payments." },
  },
  {
    key: "quotations", label: "Quotations", icon: ReceiptText, view: "quotations.view", manage: "quotations.manage",
    says: { none: "Quotations are hidden from them.", view: "Can open quotations and download PDFs.", manage: "Can create quotations. Turning one into an invoice also needs invoice editing." },
  },
  {
    key: "expenses", label: "Expenses", icon: Wallet, view: "expenses.view", manage: "expenses.manage",
    says: { none: "Expenses are hidden from them.", view: "Can see recorded expenses.", manage: "Can record and change expenses." },
  },
  {
    key: "reports", label: "Reports", icon: BarChart3, view: "income_dashboard.view",
    says: { none: "Income and reports are hidden from them.", view: "Can see income charts and financial reports." },
    unavailable: { manage: "Reports are read-only for everyone." },
  },
  {
    key: "settings", label: "Business settings", icon: Settings2, manage: "settings.manage",
    says: { none: "Business settings are hidden from them.", manage: "Can change the business name, logo, currency and default tax." },
    unavailable: { view: "Settings can only be edited or hidden." },
  },
];

const LEVELS: Array<{ id: Level; label: string; icon: LucideIcon }> = [
  { id: "none", label: "No access", icon: Minus },
  { id: "view", label: "Can view", icon: Eye },
  { id: "manage", label: "Can edit", icon: Pencil },
];

const LEVEL_LABEL: Record<Level, string> = { none: "No access", view: "Can view", manage: "Can edit" };

type Preset = { id: string; label: string; description: string; permissions: PermissionKey[] };

const PRESETS: Preset[] = [
  {
    id: "viewer", label: "View only", description: "Sees invoices, quotations, expenses and reports. Changes nothing.",
    permissions: ["invoices.view", "quotations.view", "expenses.view", "income_dashboard.view"],
  },
  {
    id: "billing", label: "Billing", description: "Creates and sends invoices and quotations.",
    permissions: ["invoices.view", "invoices.manage", "quotations.view", "quotations.manage"],
  },
  {
    id: "bookkeeping", label: "Bookkeeping", description: "Records expenses and reads invoices and reports.",
    permissions: ["expenses.view", "expenses.manage", "invoices.view", "income_dashboard.view"],
  },
  {
    id: "full", label: "Full access", description: "Everything except billing and the team, which stay with you.",
    permissions: ["invoices.view", "invoices.manage", "quotations.view", "quotations.manage", "expenses.view", "expenses.manage", "income_dashboard.view", "settings.manage"],
  },
];

const DEFAULT_PERMISSIONS: PermissionKey[] = ["invoices.view", "quotations.view"];

function offers(area: Area, level: Level) {
  if (level === "none") return true;
  return level === "view" ? Boolean(area.view) : Boolean(area.manage);
}

function levelOf(area: Area, permissions: PermissionKey[]): Level {
  if (area.manage && permissions.includes(area.manage)) return "manage";
  if (area.view && permissions.includes(area.view)) return "view";
  return "none";
}

function withLevel(area: Area, permissions: PermissionKey[], level: Level): PermissionKey[] {
  const rest = permissions.filter((key) => key !== area.view && key !== area.manage);
  if (level === "view" && area.view) return [...rest, area.view];
  if (level === "manage") return [...rest, ...(area.view ? [area.view] : []), ...(area.manage ? [area.manage] : [])];
  return rest;
}

function sameAccess(a: PermissionKey[], b: PermissionKey[]) {
  return AREAS.every((area) => levelOf(area, a) === levelOf(area, b));
}

function presetOf(permissions: PermissionKey[]) {
  return PRESETS.find((preset) => sameAccess(preset.permissions, permissions)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Access editor: role shortcuts, then one row per area                */
/* ------------------------------------------------------------------ */

function LevelPicker({ area, value, onChange, disabled }: { area: Area; value: Level; onChange: (level: Level) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={`${area.label} access`} onKeyDown={handleRadioGroupKeys} className="inline-flex w-full rounded-lg bg-muted p-0.5 sm:w-auto">
      {LEVELS.map((level) => {
        const available = offers(area, level.id);
        const selected = value === level.id;
        return (
          <button
            key={level.id}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled || !available}
            aria-label={level.label}
            title={available ? undefined : area.unavailable?.[level.id]}
            onClick={() => onChange(level.id)}
            className={cn(
              "inline-flex h-8 pointer-coarse:h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[13px] font-medium transition-[color,background-color,box-shadow] duration-200 sm:w-[112px] sm:flex-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              !available && "cursor-not-allowed text-muted-foreground/35",
              available && !selected && "text-muted-foreground hover:text-foreground",
              selected && level.id === "none" && "bg-card text-foreground shadow-[0_1px_2px_rgb(15_23_42/0.08)]",
              selected && level.id === "view" && "bg-card text-primary shadow-[0_1px_2px_rgb(15_23_42/0.08)] ring-1 ring-primary/25",
              selected && level.id === "manage" && "bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(15_23_42/0.12)]",
            )}
          >
            <level.icon className="size-3.5" aria-hidden="true" />
            {level.label}
          </button>
        );
      })}
    </div>
  );
}

function AccessEditor({ permissions, onChange, disabled }: { permissions: PermissionKey[]; onChange: (next: PermissionKey[]) => void; disabled?: boolean }) {
  const active = presetOf(permissions);
  const headingId = useId();

  return (
    <div className="grid gap-5">
      <div>
        <p id={headingId} className="text-[13px] font-medium text-foreground">Start from a role</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Pick the closest match, then adjust any area below.</p>
        <div role="group" aria-labelledby={headingId} className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {PRESETS.map((preset) => {
            const selected = active?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onChange(preset.permissions)}
                className={cn(
                  "group relative rounded-lg border bg-card px-3.5 py-3 text-left transition-[border-color,box-shadow,background-color] duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  selected ? "border-primary bg-primary/[0.04] shadow-[0_0_0_1px_var(--primary)]" : "border-border hover:border-primary/40",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{preset.label}</span>
                  <span className={cn("grid size-4 place-items-center rounded-full border transition-colors", selected ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                    {selected ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">{preset.description}</span>
              </button>
            );
          })}
        </div>
        {!active ? <p className="mt-2 text-xs text-muted-foreground"><span className="font-medium text-foreground">Custom access.</span> The choices below don&apos;t match a role exactly, and that&apos;s fine.</p> : null}
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="hidden items-center justify-between border-b border-border bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground sm:flex">
          <span>Area</span>
          <span>What they can do</span>
        </div>
        <ul className="divide-y divide-border">
          {AREAS.map((area) => {
            const level = levelOf(area, permissions);
            return (
              <li key={area.key} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition-colors duration-200", level === "none" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}>
                    <area.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{area.label}</p>
                    <p className={cn("mt-0.5 text-xs leading-5", level === "none" ? "text-muted-foreground" : "text-foreground/75")} aria-live="polite">{area.says[level]}</p>
                  </div>
                </div>
                <LevelPicker area={area} value={level} disabled={disabled} onChange={(next) => onChange(withLevel(area, permissions, next))} />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Read-only summaries                                                 */
/* ------------------------------------------------------------------ */

function AccessChips({ permissions }: { permissions: PermissionKey[] }) {
  const granted = AREAS.map((area) => ({ area, level: levelOf(area, permissions) })).filter((item) => item.level !== "none");
  if (!granted.length) return <p className="text-sm text-muted-foreground">No access to any area yet</p>;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Access">
      {granted.map(({ area, level }) => (
        <li
          key={area.key}
          title={area.says[level]}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs",
            level === "manage" ? "border-primary/20 bg-primary/[0.07] text-primary" : "border-border bg-muted/50 text-muted-foreground",
          )}
        >
          <area.icon className="size-3.5" aria-hidden="true" />
          <span className="font-medium text-foreground/90">{area.label}</span>
          <span aria-hidden="true" className="text-current/60">·</span>
          <span>{LEVEL_LABEL[level]}</span>
        </li>
      ))}
    </ul>
  );
}

function RolePill({ permissions }: { permissions: PermissionKey[] }) {
  const preset = presetOf(permissions);
  return <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{preset ? preset.label : "Custom access"}</span>;
}

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function Avatar({ name, tone = "member" }: { name: string; tone?: "owner" | "member" | "invite" }) {
  if (tone === "invite") {
    return <span className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground"><Mail className="size-4" /></span>;
  }
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold", tone === "owner" ? "bg-sidebar text-[#5fe3d2] ring-1 ring-[#5fe3d2]/30" : "bg-primary/10 text-primary")}>
      {initialsOf(name) || "?"}
    </span>
  );
}

function Person({ avatar, title, subtitle, badge }: { avatar: ReactNode; title: string; subtitle: string; badge?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {avatar}
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-foreground"><span className="truncate">{title}</span>{badge}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function TeamManagementPage() {
  const toast = useToast();
  const mounted = useHydrated();
  const subscription = useSubscription();
  const user = getStoredUserInfo();
  const isOwner = user?.workspaceRole === "OWNER";
  const paid = isPaidPlan(subscription.data?.plan);
  const canLoadTeam = Boolean(isOwner && paid);
  const pendingInvites = usePendingTeamInvites(canLoadTeam);
  const members = useTeamMembers(canLoadTeam);
  const [upgrading, setUpgrading] = useState(false);
  const [inviting, setInviting] = useState<boolean | null>(null);

  const startCheckout = async () => {
    setUpgrading(true);
    try {
      const checkout = await subscriptionService.upgrade();
      window.location.href = checkout.url;
    } catch (error) {
      toast(getCustomerApiErrorMessage(error, "Checkout didn't open. Try again."), "error");
      setUpgrading(false);
    }
  };

  if (!mounted || subscription.isLoading) return <PageSkeleton />;

  if (subscription.isError) {
    return (
      <div className="grid gap-6">
        <PageHeader title="Team" description="Who can use this workspace, and what each person can do." />
        <ErrorState description={getCustomerApiErrorMessage(subscription.error, "We couldn't load your plan.")} onRetry={() => void subscription.refetch()} />
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="grid gap-6">
        <PageHeader title="Team" description="Who can use this workspace, and what each person can do." />
        <ErrorState title="Only the workspace owner can manage the team" description="Ask the owner if you need different access." />
      </div>
    );
  }

  const ownerName = user?.name || user?.email || "You";
  const refetch = () => { void pendingInvites.refetch(); void members.refetch(); };
  const memberList = members.data ?? [];
  const inviteList = pendingInvites.data ?? [];
  const loading = paid && (pendingInvites.isLoading || members.isLoading);
  const error = pendingInvites.error ?? members.error;
  const empty = paid && !loading && !memberList.length && !inviteList.length;
  // Open the invite panel by default when there's nobody else yet.
  const composerOpen = paid && (inviting ?? empty);

  const summary = paid && !loading
    ? `${memberList.length + 1} ${memberList.length ? "people" : "person"} in this workspace${inviteList.length ? `, ${inviteList.length} ${inviteList.length === 1 ? "invite" : "invites"} waiting` : ""}.`
    : "Who can use this workspace, and what each person can do.";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Team"
        description={summary}
        actions={paid ? (
          <>
            <Button variant="secondary" size="icon" title="Refresh" aria-label="Refresh team" onClick={refetch}><RefreshCw /></Button>
            {composerOpen ? null : <Button onClick={() => setInviting(true)}><MailPlus />Invite teammate</Button>}
          </>
        ) : undefined}
      />

      {error ? <ErrorState description={getCustomerApiErrorMessage(error)} onRetry={refetch} /> : null}

      {composerOpen ? <InviteComposer onClose={() => setInviting(false)} /> : null}

      <section aria-label="People" className="overflow-hidden rounded-xl border border-border bg-card">
        {paid ? null : <LockedInviteRow onUpgrade={startCheckout} upgrading={upgrading} />}

        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <h2 className="text-sm font-semibold text-foreground">People</h2>
          {paid && !loading ? <span className="tabular text-xs text-muted-foreground">{memberList.length + 1}</span> : null}
        </div>

        <ul className="divide-y divide-border">
          <li className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <Person
              avatar={<Avatar name={ownerName} tone="owner" />}
              title={ownerName}
              subtitle={user?.email ?? ""}
              badge={<><span className="rounded-full bg-sidebar px-2 py-0.5 text-[11px] font-medium text-[#5fe3d2]">Owner</span><span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">You</span></>}
            />
            <p className="text-sm text-muted-foreground lg:text-right">Full access, including billing and the team.</p>
          </li>

          {loading ? <RosterSkeleton /> : null}
          {!loading && paid ? memberList.map((member) => <MemberRow key={member.userId} member={member} />) : null}
        </ul>

        {!loading && paid && inviteList.length ? (
          <>
            <div className="flex items-center justify-between gap-3 border-y border-border bg-muted/30 px-5 py-2.5">
              <h2 className="text-xs font-medium text-muted-foreground">Waiting to join</h2>
              <span className="tabular text-xs text-muted-foreground">{inviteList.length}</span>
            </div>
            <ul className="divide-y divide-border">
              {inviteList.map((invite) => <InviteeRow key={invite.id} invite={invite} />)}
            </ul>
          </>
        ) : null}

        {empty && !composerOpen ? (
          <div className="border-t border-border px-5 py-8 text-center">
            <p className="text-sm font-medium text-foreground">It&apos;s just you for now</p>
            <p className="mt-1 text-sm text-muted-foreground">Invite someone and choose what they can see and change.</p>
            <Button className="mt-4" onClick={() => setInviting(true)}><MailPlus />Invite teammate</Button>
          </div>
        ) : null}
      </section>

      <AccessLegend />
    </div>
  );
}

function AccessLegend() {
  return (
    <section aria-label="What access levels mean" className="grid gap-4 rounded-xl border border-dashed border-border px-5 py-4 sm:grid-cols-3">
      {[
        { icon: Minus, title: "No access", body: "The area doesn't appear for them at all." },
        { icon: Eye, title: "Can view", body: "They can open and read records, and download PDFs." },
        { icon: Pencil, title: "Can edit", body: "They can also create, change and delete records." },
      ].map((item) => (
        <div key={item.title} className="flex items-start gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"><item.icon className="size-3.5" /></span>
          <div>
            <p className="text-[13px] font-medium text-foreground">{item.title}</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{item.body}</p>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground sm:col-span-3">Changes to someone&apos;s access apply the next time they sign in.</p>
    </section>
  );
}

function RosterSkeleton() {
  return (
    <>
      {[0, 1].map((index) => (
        <li key={index} className="flex items-center gap-3 px-5 py-4" aria-hidden="true">
          <span className="size-10 animate-pulse rounded-full bg-muted" />
          <span className="grid gap-1.5">
            <span className="h-3.5 w-40 animate-pulse rounded bg-muted" />
            <span className="h-3 w-56 animate-pulse rounded bg-muted" />
          </span>
        </li>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Invite                                                              */
/* ------------------------------------------------------------------ */

function InviteComposer({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const createInvite = useCreateTeamInvite();
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState<PermissionKey[]>(DEFAULT_PERMISSIONS);
  const [sent, setSent] = useState<{ email: string; link: string } | null>(null);
  const valid = /\S+@\S+\.\S+/.test(email.trim());

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) {
      toast("Enter the email address of the person you want to invite.", "warning");
      return;
    }
    const address = email.trim();
    try {
      const invite = await createInvite.mutateAsync({ email: address, permissions });
      setEmail("");
      setPermissions(DEFAULT_PERMISSIONS);
      setSent({ email: address, link: invite.inviteLink ?? "" });
      toast(`Invite sent to ${address}.`, "success");
    } catch (error) {
      const code = getCustomerApiErrorCode(error);
      toast(code === "TEAM_REQUIRES_PAID_PLAN" ? "Upgrade to the Paid plan to invite people." : getCustomerApiErrorMessage(error), code === "TEAM_REQUIRES_PAID_PLAN" ? "warning" : "error");
    }
  };

  const copy = async () => {
    if (!sent?.link) return;
    await navigator.clipboard.writeText(sent.link);
    toast("Invite link copied.", "success");
  };

  return (
    <section aria-label="Invite a teammate" className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><MailPlus className="size-4" /></span>
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">Invite a teammate</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">They&apos;ll get an email with a link to join this workspace.</p>
          </div>
        </div>
        <Button size="icon" variant="ghost" className="size-8" aria-label="Close invite panel" onClick={onClose}><X /></Button>
      </div>

      {sent ? (
        <div className="flex flex-col gap-2 border-b border-success/20 bg-success/[0.06] px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between" role="status">
          <p className="flex flex-wrap items-center gap-x-1.5 text-foreground">
            <Check className="size-4 text-success" />Invite sent to <span className="font-medium">{sent.email}</span>.
            {sent.link ? <span className="text-muted-foreground">If the email doesn&apos;t arrive, share the link instead.</span> : null}
          </p>
          <div className="flex gap-1">
            {sent.link ? <Button size="sm" variant="secondary" onClick={() => void copy()}><Clipboard />Copy link</Button> : null}
            <Button size="sm" variant="ghost" aria-label="Dismiss" onClick={() => setSent(null)}><X /></Button>
          </div>
        </div>
      ) : null}

      <form onSubmit={submit}>
        <div className="grid gap-6 px-5 py-5">
          <label className="grid max-w-md gap-1.5">
            <span className="text-[13px] font-medium text-foreground">Email address</span>
            <span className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" className="pl-9" />
            </span>
          </label>
          <AccessEditor permissions={permissions} onChange={setPermissions} disabled={createInvite.isPending} />
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">You can change their access at any time.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={createInvite.isPending} disabled={!email.trim()}><MailPlus />Send invite</Button>
          </div>
        </div>
      </form>
    </section>
  );
}

function LockedInviteRow({ onUpgrade, upgrading }: { onUpgrade: () => void; upgrading: boolean }) {
  return (
    <div className="border-b border-border bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[#5fe3d2]"><Lock className="size-4" /></span>
          <div>
            <p className="text-sm font-medium text-white">Invite your team on the Paid plan</p>
            <p className="mt-0.5 max-w-xl text-sm text-sidebar-muted">Add people to this workspace and choose, area by area, what each person can see and change.</p>
          </div>
        </div>
        <Button onClick={onUpgrade} isLoading={upgrading} className="bg-[#2ed3bf] text-[#0c2f2c] hover:bg-[#5fe3d2]"><Zap />Upgrade to Paid</Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rows                                                                */
/* ------------------------------------------------------------------ */

function MemberRow({ member }: { member: TeamMember }) {
  const toast = useToast();
  const updateMember = useUpdateMemberPermissions();
  const removeMember = useRemoveTeamMember();
  const [editing, setEditing] = useState(false);
  const [permissions, setPermissions] = useState<PermissionKey[]>(member.permissions);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const dirty = useMemo(() => !sameAccess(permissions, member.permissions), [member.permissions, permissions]);
  const saving = updateMember.isPending && updateMember.variables?.memberId === member.userId;

  const cancel = () => { setPermissions(member.permissions); setEditing(false); };
  const save = () => updateMember.mutate(
    { memberId: member.userId, permissions },
    {
      onSuccess: () => { toast(`Access updated for ${member.name}. It applies the next time they sign in.`, "success"); setEditing(false); },
      onError: (error) => toast(getCustomerApiErrorMessage(error), "error"),
    },
  );

  return (
    <li className={cn(!editing && "row-accent hover:bg-muted/30", editing && "bg-muted/30")}>
      <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:gap-6">
        <div className="lg:w-72 lg:shrink-0">
          <Person avatar={<Avatar name={member.name} />} title={member.name} subtitle={`${member.email} · Joined ${formatDate(member.joinedAt)}`} badge={<RolePill permissions={member.permissions} />} />
        </div>
        <div className="min-w-0 flex-1">{editing ? <p className="text-sm text-muted-foreground">Choose what {member.name.split(" ")[0]} can see and change.</p> : <AccessChips permissions={member.permissions} />}</div>
        {editing ? null : (
          <div className="flex shrink-0 justify-end gap-1">
            <Button size="sm" variant="secondary" onClick={() => { setPermissions(member.permissions); setEditing(true); }}><Pencil />Edit access</Button>
            <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:bg-error/10 hover:text-error" title="Remove from team" aria-label={`Remove ${member.name}`} onClick={() => setConfirmRemove(true)}><UserMinus /></Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="px-5 pb-5">
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <AccessEditor permissions={permissions} onChange={setPermissions} disabled={saving} />
          </div>
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">{dirty ? "You have unsaved changes." : "No changes yet."}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={cancel} disabled={saving}>Cancel</Button>
              <Button onClick={save} disabled={!dirty} isLoading={saving}>Save access</Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmRemove}
        title={`Remove ${member.name}?`}
        description={`${member.email} will lose access to this workspace right away. You can invite them again later.`}
        confirmLabel="Remove member"
        destructive
        loading={removeMember.isPending && removeMember.variables === member.userId}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => removeMember.mutate(member.userId, {
          onSuccess: () => { toast(`${member.name} removed from the team.`, "success"); setConfirmRemove(false); },
          onError: (error) => toast(getCustomerApiErrorMessage(error), "error"),
        })}
      />
    </li>
  );
}

function InviteeRow({ invite }: { invite: TeamInvite }) {
  const toast = useToast();
  const cancelInvite = useCancelTeamInvite();
  const cancelling = cancelInvite.isPending && cancelInvite.variables === invite.id;
  const permissions = invite.permissions.length ? invite.permissions : DEFAULT_PERMISSIONS;

  const copy = async () => {
    if (!invite.inviteLink) return;
    await navigator.clipboard.writeText(invite.inviteLink);
    toast("Invite link copied.", "success");
  };

  return (
    <li className="row-accent flex flex-col gap-3 px-5 py-4 hover:bg-muted/30 lg:flex-row lg:items-center lg:gap-6">
      <div className="lg:w-72 lg:shrink-0">
        <Person
          avatar={<Avatar name={invite.email} tone="invite" />}
          title={invite.email}
          subtitle={`Invite expires ${formatDate(invite.expiresAt)}`}
          badge={<span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">Pending</span>}
        />
      </div>
      <div className="min-w-0 flex-1"><AccessChips permissions={permissions} /></div>
      <div className="flex shrink-0 justify-end gap-1">
        <Button size="sm" variant="ghost" disabled={!invite.inviteLink} onClick={() => void copy()}><Clipboard />Copy link</Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground hover:bg-error/10 hover:text-error"
          isLoading={cancelling}
          onClick={() => cancelInvite.mutate(invite.id, { onSuccess: () => toast(`Invite for ${invite.email} cancelled.`, "success"), onError: (error) => toast(getCustomerApiErrorMessage(error), "error") })}
        >
          Cancel invite
        </Button>
      </div>
    </li>
  );
}
