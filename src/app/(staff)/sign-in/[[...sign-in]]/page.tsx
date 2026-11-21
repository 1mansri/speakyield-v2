import { SignIn } from "@clerk/nextjs";
import { config } from "@/composition/config";
import { StaffShell } from "@/ui/staff/StaffShell";

/** Clerk's sign-in for buyers, delivery partners and admins (docs/07 B1). Farmers never sign in. */
export default function SignInPage() {
  return (
    <StaffShell signedIn={false} width="centre">
      <h1>ख़रीदार और डिलीवरी पार्टनर</h1>
      <div className="auth">
        <SignIn path={config.staff.signInPath} signUpUrl={config.staff.signUpPath} />
      </div>
    </StaffShell>
  );
}
