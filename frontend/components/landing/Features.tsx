import { Card, CardContent } from "@/components/ui/card";
import {
  FileText,
  Brain,
 ShieldCheck,
  Search,
  Activity,
  Pill,
} from "lucide-react";

const features = [
  {
    icon: FileText,
    title: "Medical Records",
    description:
      "Store prescriptions, lab reports, imaging reports, and discharge summaries securely.",
  },
  {
    icon: Brain,
    title: "AI Report Explanation",
    description:
      "Understand complex medical reports with AI-powered explanations in simple language.",
  },
  {
    icon: Search,
    title: "Smart Search",
    description:
      "Instantly find any report, prescription, or diagnosis using intelligent search.",
  },
  {
    icon: Activity,
    title: "Health Timeline",
    description:
      "Visualize your complete health journey with an organized medical timeline.",
  },
  {
    icon: Pill,
    title: "Medication Management",
    description:
      "Track medicines, prescriptions, and dosage history in one place.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & Security",
    description:
      "Your health records are protected with modern security and privacy practices.",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="text-center">
          <h2 className="text-4xl font-bold">
            Everything You Need to Manage Your Health
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Velora Health combines secure record management, artificial
            intelligence, and health insights into one powerful platform.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              <CardContent className="space-y-4 p-8">
                <feature.icon className="h-10 w-10 text-emerald-600" />

                <h3 className="text-xl font-semibold">
                  {feature.title}
                </h3>

                <p className="text-gray-600">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}