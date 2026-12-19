import type { ReactNode } from "react";
import { RegisterProvider } from "@/components/register/register-provider";

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return <RegisterProvider>{children}</RegisterProvider>;
}
