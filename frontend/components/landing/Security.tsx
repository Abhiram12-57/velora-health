import { ShieldCheck, Lock, Database } from "lucide-react";

const securityFeatures = [
  {
    icon: ShieldCheck,
    title: "Privacy First",
    description:
      "Your medical records belong to you. We never share your data without your permission.",
  },
  {
    icon: Lock,
    title: "Secure Authentication",
    description:
      "Modern authentication and encrypted communication help protect your account and sensitive health information.",
  },
  {
    icon: Database,
    title: "Organized Health Records",
    description:
      "Store your prescriptions, reports, and medical history in one secure location for easy access.",
  },
];

export default function Security() {
  return (
    <section id="security" className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="text-center">
          <h2 className="text-4xl font-bold">
            Your Health Data, Protected
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Velora Health is built with security and privacy at its core, helping
            you confidently manage your medical information.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {securityFeatures.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border bg-slate-50 p-8 transition hover:shadow-xl"
            >
              <item.icon className="h-10 w-10 text-emerald-600" />

              <h3 className="mt-6 text-xl font-semibold">
                {item.title}
              </h3>

              <p className="mt-4 text-gray-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}