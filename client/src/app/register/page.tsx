import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { Loading } from "@/components/ui";
export const metadata = { title: "Join the game" };
export default function RegisterPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AuthForm register />
    </Suspense>
  );
}
