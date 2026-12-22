import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { Loading } from "@/components/ui";
export const metadata = { title: "Welcome back" };
export default function LoginPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AuthForm />
    </Suspense>
  );
}
