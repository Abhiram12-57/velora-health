"use client";

import { useState } from "react";
import { Award, Building2, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, MapPin, Phone, Star, Stethoscope, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Specialist {
  name: string;
  designation: string;
  qualification: string;
  experience: string;
  specialty: string;
}

interface Hospital {
  id: string;
  name: string;
  city: string;
  location: string;
  rating: string;
  reviewsCount: string;
  accreditation: string;
  famousFor: string[];
  specialists: Specialist[];
  emergencyPhone: string;
  website: string;
}

const PREMIER_HOSPITALS: Hospital[] = [
  {
    id: "aig",
    name: "AIG Hospitals (Asian Institute of Gastroenterology)",
    city: "Hyderabad",
    location: "Gachibowli, Hyderabad, Telangana",
    rating: "4.9",
    reviewsCount: "38,500+ reviews",
    accreditation: "JCI & NABH Accredited Center of Excellence",
    famousFor: [
      "Medical & Surgical Gastroenterology",
      "Hepatology & Liver Transplant",
      "Advanced Therapeutic Endoscopy & ERCP",
      "GI Oncology & Robotic Surgery",
    ],
    specialists: [
      {
        name: "Dr. D. Nageshwar Reddy",
        designation: "Chairman & Chief of Gastroenterology",
        qualification: "MD, DM, D.Sc, FRCP, FACG (Padma Bhushan)",
        experience: "35+ years experience",
        specialty: "Advanced Therapeutic Endoscopy & Pancreatobiliary Care",
      },
      {
        name: "Dr. G. V. Rao",
        designation: "Director & Chief of Surgical Gastroenterology",
        qualification: "MS, MCh, FRCS (Edin), FACS",
        experience: "30+ years experience",
        specialty: "Minimally Invasive GI Surgery & Robotic Oncology",
      },
      {
        name: "Dr. P. N. Rao",
        designation: "Chief Hepatologist & Liver Transplant Specialist",
        qualification: "MD, DM (Hepatology)",
        experience: "25+ years experience",
        specialty: "Cirrhosis, Fatty Liver & Liver Transplantation",
      },
    ],
    emergencyPhone: "+91 40 4244 4222",
    website: "https://aighospitals.com",
  },
  {
    id: "apollo",
    name: "Apollo Health City (Apollo Hospitals)",
    city: "Hyderabad",
    location: "Jubilee Hills, Hyderabad, Telangana",
    rating: "4.8",
    reviewsCount: "52,000+ reviews",
    accreditation: "JCI & NABH Super-Specialty Hospital",
    famousFor: [
      "Interventional Cardiology & Coronary Angioplasty",
      "Orthopedics, Robotic Knee & Joint Replacement",
      "Cancer Institute & Proton Therapy",
      "Neurology, Stroke Unit & Neurosurgery",
    ],
    specialists: [
      {
        name: "Dr. A. Sreenivas Kumar",
        designation: "Director of Interventional Cardiology",
        qualification: "MD, DM, FACC, FSCAI, FESC",
        experience: "26+ years experience",
        specialty: "Complex Angioplasty, TAVR & Structural Heart Interventions",
      },
      {
        name: "Dr. K. J. Reddy",
        designation: "Senior Consultant Orthopedic Surgeon",
        qualification: "MS (Ortho), FRCS (Eng), FRCS (Edin), MCh",
        experience: "30+ years experience",
        specialty: "Robotic Joint Replacement & Arthroscopic Sports Surgery",
      },
      {
        name: "Dr. Vijay Anand Reddy",
        designation: "Director, Apollo Cancer Institute",
        qualification: "MD, DNB, ESMO",
        experience: "28+ years experience",
        specialty: "Radiation & Precision Clinical Oncology",
      },
    ],
    emergencyPhone: "1066 / +91 40 2360 7777",
    website: "https://apollohospitals.com",
  },
  {
    id: "star",
    name: "Star Hospitals",
    city: "Hyderabad",
    location: "Banjara Hills & Nanakramguda, Hyderabad",
    rating: "4.8",
    reviewsCount: "28,000+ reviews",
    accreditation: "NABH & NABL Cardiac Sciences Leader",
    famousFor: [
      "Cardiovascular Thoracic Surgery & CABG",
      "Interventional Cardiology & Pacemakers",
      "Pulmonology & Sleep Medicine",
      "Orthopedics & Spine Surgery",
    ],
    specialists: [
      {
        name: "Dr. Gopichand Mannam",
        designation: "Chief Cardiothoracic Surgeon & MD",
        qualification: "MS, FRCS (Edin), FRCS (Glasg)",
        experience: "35+ years (30,000+ Heart Surgeries)",
        specialty: "Minimally Invasive CABG, Valve Repairs & Aortic Surgeries",
      },
      {
        name: "Dr. Ramesh Gudapati",
        designation: "Chief Interventional Cardiologist",
        qualification: "MD, DM (Cardiology), FACC",
        experience: "25+ years experience",
        specialty: "Complex Angioplasty, CRT Pacemakers & Heart Failure",
      },
    ],
    emergencyPhone: "+91 40 4477 7777",
    website: "https://starhospitals.in",
  },
  {
    id: "yashoda",
    name: "Yashoda Hospitals",
    city: "Hyderabad",
    location: "Somajiguda, Hitec City & Secunderabad",
    rating: "4.8",
    reviewsCount: "45,000+ reviews",
    accreditation: "NABH Multi-Specialty Quaternary Hospital",
    famousFor: [
      "Comprehensive Oncology & MR-Linac Radiation",
      "Neurosciences, Epilepsy & Stroke Center",
      "Interventional Pulmonology & Lung Care",
      "Renal Transplant & Nephrology",
    ],
    specialists: [
      {
        name: "Dr. P. N. Rao",
        designation: "Senior Surgical Oncologist",
        qualification: "MS, MCh (Surgical Oncology)",
        experience: "25+ years experience",
        specialty: "Robotic Cancer Surgery & Head-Neck / GI Oncology",
      },
      {
        name: "Dr. G. Srinivas",
        designation: "Senior Interventional Pulmonologist",
        qualification: "MD, FCCP (USA), FAPSR",
        experience: "22+ years experience",
        specialty: "Bronchoscopy, Severe Asthma, COPD & Interstitial Lungs",
      },
      {
        name: "Dr. R. Rajasekhar",
        designation: "Chief Neurologist & Stroke Lead",
        qualification: "MD, DM (Neurology)",
        experience: "24+ years experience",
        specialty: "Migraine, Stroke Thrombolysis & Movement Disorders",
      },
    ],
    emergencyPhone: "+91 40 4567 4567",
    website: "https://yashodahospitals.com",
  },
  {
    id: "continental",
    name: "Continental Hospitals",
    city: "Hyderabad",
    location: "Financial District, Gachibowli, Hyderabad",
    rating: "4.7",
    reviewsCount: "22,000+ reviews",
    accreditation: "JCI & NABH Accredited Healthcare",
    famousFor: [
      "Medical & Surgical Gastroenterology",
      "Comprehensive Cancer Care & Oncology",
      "Emergency, Trauma & Critical Care",
      "Endocrinology & Diabetic Foot Clinic",
    ],
    specialists: [
      {
        name: "Dr. Guru N. Reddy",
        designation: "Founder Chairman & Senior Gastroenterologist",
        qualification: "MD, FACP, FACG, FASGE (USA)",
        experience: "32+ years experience",
        specialty: "Complex GI Disorders, Endoscopy & Liver Care",
      },
      {
        name: "Dr. Meeraji Rao",
        designation: "Senior Interventional Cardiologist",
        qualification: "MD, DM (Cardiology)",
        experience: "20+ years experience",
        specialty: "Angioplasty, Hypertension & Cardiac Rehab",
      },
    ],
    emergencyPhone: "+91 40 6700 0000",
    website: "https://continentalhospitals.com",
  },
];

export function HospitalDirectoryCard() {
  const [expandedId, setExpandedId] = useState<string | null>("aig");

  return (
    <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Top Hospital Centers & Doctors</h3>
        </div>
        <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          Verified Directory
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Renowned accredited hospitals and senior specialists referenced by Velora AI for specialized clinical evaluations.
      </p>

      <div className="space-y-2.5 pt-1">
        {PREMIER_HOSPITALS.map((hosp) => {
          const isExpanded = expandedId === hosp.id;
          return (
            <div
              key={hosp.id}
              className="rounded-xl border border-border bg-card/60 overflow-hidden transition hover:border-primary/30"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : hosp.id)}
                className="w-full p-3 text-left flex items-start justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">{hosp.name}</h4>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-md shrink-0">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {hosp.rating}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 text-primary shrink-0" />
                    <span className="truncate">{hosp.location}</span>
                  </p>
                </div>
                <div className="text-muted-foreground shrink-0 mt-0.5">
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-border/60 space-y-2.5 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Famous For</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {hosp.famousFor.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-foreground"
                        >
                          <CheckCircle2 className="h-2.5 w-2.5 text-primary" />
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Key Specialists & Doctors</p>
                    <div className="space-y-1.5 mt-1">
                      {hosp.specialists.map((doc) => (
                        <div key={doc.name} className="rounded-lg bg-muted/40 p-2 text-[11px] space-y-0.5 border border-border/40">
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-foreground">{doc.name}</p>
                            <span className="text-[10px] text-primary font-semibold">{doc.experience}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground">{doc.designation}</p>
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Focus: {doc.specialty}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3 text-primary" />
                      {hosp.emergencyPhone}
                    </span>
                    <a
                      href={hosp.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                    >
                      <span>Website</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
