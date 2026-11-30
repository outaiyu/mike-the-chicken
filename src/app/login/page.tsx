import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign in | Mike the Chicken",
};

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-14">
      <h1 className="mb-6 text-center text-3xl font-black text-amber-950">Join the fan hub</h1>
      <AuthForm />
    </main>
  );
}
