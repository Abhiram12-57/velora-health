import { Upload, Brain, Activity } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Upload Medical Records",
    description:
      "Securely upload prescriptions, lab reports, imaging reports, and hospital documents.",
  },
  {
    icon: Brain,
    title: "AI Understands Your Reports",
    description:
      "Artificial intelligence extracts important information and explains medical terms in simple language.",
  },
  {
    icon: Activity,
    title: "Track Your Health",
    description:
      "View your complete medical journey through an organized health timeline and personalized insights.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-slate-50 py-24"
    >
      <div className="mx-auto max-w-7xl px-6">

        <div className="text-center">
          <h2 className="text-4xl font-bold">
            How Velora Health Works
          </h2>

          <p className="mt-4 text-gray-600">
            Three simple steps to organize and understand your health.
          </p>
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-3">

          {steps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl bg-white p-8 shadow-lg transition hover:-translate-y-2"
            >
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <step.icon className="h-7 w-7 text-emerald-600" />
              </div>

              <p className="mb-2 text-sm font-semibold text-emerald-600">
                Step {index + 1}
              </p>

              <h3 className="text-xl font-bold">
                {step.title}
              </h3>

              <p className="mt-4 text-gray-600">
                {step.description}
              </p>
            </div>
          ))}

        </div>
      </div>
    </section>
  );
}