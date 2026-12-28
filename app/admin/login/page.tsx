"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminAuthFrame } from "@/components/admin/admin-auth-frame";
import { Button, Input } from "@/components/common/ui";
import { useToast } from "@/components/common/toast";
import { useLogin } from "@/hooks/useAdmin";
import { ROUTES } from "@/lib/constants";

const schema = z.object({
  email: z.email("Enter a valid admin email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type LoginValues = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const login = useLogin();
  const toast = useToast();
  const form = useForm<LoginValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;
  const onSubmit = (values: LoginValues) => {
    login.mutate(values, {
      onSuccess: () => {
        toast("Signed in", "success");
        const nextUrl = new URLSearchParams(window.location.search).get("next");
        router.replace(nextUrl?.startsWith("/admin") ? nextUrl : ROUTES.dashboard);
      },
      onError: () => toast("Those credentials didn't work. Check your email and password.", "error"),
    });
  };
  return (
    <AdminAuthFrame title="Sign in to admin" description="Use your administrator account to manage InvoRights." footer={<>Not an admin? <Link className="font-medium text-primary hover:underline" href="/login">Go to customer sign in</Link></>}>
      <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label className="grid gap-1.5" htmlFor="email">
          <span className="text-[13px] font-medium text-foreground">Email</span>
          <Input id="email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...form.register("email")} />
          {errors.email ? <span role="alert" className="text-xs text-error">{errors.email.message}</span> : null}
        </label>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[13px] font-medium text-foreground" htmlFor="password">Password</label>
            <Link className="text-xs font-medium text-primary hover:underline" href={ROUTES.forgotPassword}>Forgot password?</Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} {...form.register("password")} />
          {errors.password ? <span role="alert" className="text-xs text-error">{errors.password.message}</span> : null}
        </div>
        <Button className="mt-2 h-10 w-full" type="submit" isLoading={login.isPending}>Sign in</Button>
      </form>
    </AdminAuthFrame>
  );
}
