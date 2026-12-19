import { RegisterProvider } from "@/components/register/register-provider";

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RegisterProvider>{children}</RegisterProvider>;
}
