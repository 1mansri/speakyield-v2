import { SignUp } from "@clerk/nextjs";
import { config } from "@/composition/config";
import { StaffShell } from "@/ui/staff/StaffShell";

/** Clerk's sign-up for buyers and delivery partners (docs/07 B1); the role is chosen on /join after it. */
export default function SignUpPage() {
  return (
    <StaffShell signedIn={false} width="centre">
      <h1>ख़रीदार और डिलीवरी पार्टनर</h1>
      <div className="auth">
        <SignUp path={config.staff.signUpPath} signInUrl={config.staff.signInPath} />
      </div>
    </StaffShell>
  );
}
