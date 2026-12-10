"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Eye, FileText, HeartPulse, Info, Search, Sparkles } from "lucide-react";
import { apiClient } from "@/lib/api/client";

type BodyRegion = {
  id: string;
  name: string;
  group: string;
  description: string;
  keywords: string[];
  point: [number, number];
  wellness?: { title: string; duration: string; difficulty: string; instructions: string };
};

type RegionRecord = {
  id: number;
  diagnosis: string;
  chief_complaint: string;
  created_at: string;
  appointment_id: number;
};

type RegionDocument = {
  id: number;
  original_filename: string;
  document_category: string;
  upload_date: string;
  description?: string | null;
};

type RegionAppointment = { id: number; appointment_date: string; status: string; reason: string; symptoms?: string | null };
type RegionRecords = { records: RegionRecord[]; documents: RegionDocument[]; appointments: RegionAppointment[] };

const REGIONS: BodyRegion[] = [
  { id: "brain", name: "Brain", group: "Head", description: "The brain and spinal cord form the central nervous system and coordinate many body functions.", keywords: ["brain", "head", "neural"], point: [200, 48] },
  { id: "eyes", name: "Eyes", group: "Head", description: "The eyes gather visual information. Eye-health information and prescriptions should be discussed with an eye-care professional.", keywords: ["eye", "eyes", "vision", "sight"], point: [190, 67], wellness: { title: "Screen-break routine", duration: "2 minutes", difficulty: "Easy", instructions: "Look away from your screen at a distant point, blink naturally, and rest your eyes. Follow any advice from your eye-care professional." } },
  { id: "ears", name: "Ears", group: "Head", description: "The ears are involved in hearing and balance.", keywords: ["ear", "ears", "hearing"], point: [175, 71] },
  { id: "sinuses", name: "Nose and sinuses", group: "Head", description: "The nose and sinus passages contribute to breathing and the sense of smell.", keywords: ["nose", "sinus", "sinuses"], point: [200, 78] },
  { id: "mouth", name: "Mouth and gums", group: "Dental", description: "The mouth, gums, and tongue support eating, speaking, and oral health.", keywords: ["mouth", "gum", "gums", "dental", "oral"], point: [200, 89] },
  { id: "teeth", name: "Teeth", group: "Dental", description: "Teeth help bite and chew food. This map cannot identify dental conditions.", keywords: ["tooth", "teeth", "dental"], point: [200, 84], wellness: { title: "Oral-care reflection", duration: "1 minute", difficulty: "Easy", instructions: "Consider whether you have a regular oral-care routine and whether it is time to schedule a dental visit." } },
  { id: "throat", name: "Throat", group: "Head", description: "The throat is shared by pathways involved in breathing, swallowing, and voice.", keywords: ["throat"], point: [200, 104] },
  { id: "lungs", name: "Lungs", group: "Chest", description: "The lungs exchange oxygen and carbon dioxide as part of breathing.", keywords: ["lung", "lungs", "respiratory", "breathing"], point: [220, 144], wellness: { title: "Gentle paced breathing", duration: "2 minutes", difficulty: "Easy", instructions: "Sit comfortably and breathe at a pace that feels natural. Do not force or hold your breath; stop if you feel unwell." } },
  { id: "heart", name: "Heart", group: "Chest", description: "The heart pumps blood through the circulatory system. This educational map does not assess heart health.", keywords: ["heart", "cardiac", "cardiovascular"], point: [193, 151], wellness: { title: "Relaxed walking", duration: "5 minutes", difficulty: "Easy", instructions: "If walking is comfortable and appropriate for you, take a gentle walk at your own pace. Follow any activity guidance from your care team." } },
  { id: "liver", name: "Liver", group: "Abdomen", description: "The liver performs many functions, including processing nutrients and producing substances needed by the body.", keywords: ["liver", "hepatic"], point: [177, 190] },
  { id: "stomach", name: "Stomach", group: "Abdomen", description: "The stomach helps break down food as part of digestion.", keywords: ["stomach", "digestive", "digestion"], point: [218, 190] },
  { id: "spleen", name: "Spleen", group: "Abdomen", description: "The spleen is part of the lymphatic and immune systems.", keywords: ["spleen"], point: [232, 188] },
  { id: "pancreas", name: "Pancreas", group: "Abdomen", description: "The pancreas produces digestive enzymes and hormones involved in blood sugar regulation.", keywords: ["pancreas"], point: [201, 204] },
  { id: "intestines", name: "Intestines", group: "Abdomen", description: "The small and large intestines are part of the digestive system and absorb nutrients and water.", keywords: ["intestine", "intestines", "bowel", "colon"], point: [201, 223] },
  { id: "kidneys", name: "Kidneys", group: "Urinary", description: "The kidneys filter blood and help regulate fluid and electrolyte balance.", keywords: ["kidney", "kidneys", "renal"], point: [224, 219] },
  { id: "bladder", name: "Bladder", group: "Urinary", description: "The bladder stores urine before it leaves the body.", keywords: ["bladder", "urinary"], point: [200, 254] },
  { id: "spine", name: "Spine and back", group: "Musculoskeletal", description: "The spine supports the body and protects the spinal cord.", keywords: ["spine", "back", "spinal"], point: [200, 177], wellness: { title: "Gentle posture reset", duration: "2 minutes", difficulty: "Easy", instructions: "Find a comfortable position, relax your shoulders, and gently change posture. Avoid movements that cause pain." } },
  { id: "shoulders", name: "Shoulders", group: "Musculoskeletal", description: "The shoulder joints connect the arms to the torso and allow a wide range of movement.", keywords: ["shoulder", "shoulders"], point: [156, 115], wellness: { title: "Shoulder mobility", duration: "2 minutes", difficulty: "Easy", instructions: "Slowly roll your shoulders within a comfortable range. Stop if you feel pain or dizziness." } },
  { id: "arms", name: "Arms and hands", group: "Musculoskeletal", description: "The arms, wrists, and hands support reaching, lifting, and fine-motor tasks.", keywords: ["arm", "arms", "hand", "hands", "wrist", "wrists"], point: [125, 181] },
  { id: "elbows", name: "Elbows", group: "Musculoskeletal", description: "The elbows connect the upper and lower arms and help position the hands.", keywords: ["elbow", "elbows"], point: [143, 166] },
  { id: "hips", name: "Hips", group: "Musculoskeletal", description: "The hips connect the torso to the legs and support standing and movement.", keywords: ["hip", "hips"], point: [179, 273] },
  { id: "legs", name: "Legs and knees", group: "Musculoskeletal", description: "The legs support standing and movement; the knees are major weight-bearing joints.", keywords: ["leg", "legs", "knee", "knees"], point: [181, 333], wellness: { title: "Comfortable leg movement", duration: "3 minutes", difficulty: "Easy", instructions: "Try gentle ankle or knee movement while seated, only within a comfortable range. Follow your clinician's instructions." } },
  { id: "ankles-feet", name: "Ankles and feet", group: "Musculoskeletal", description: "The ankles and feet support balance and movement.", keywords: ["ankle", "ankles", "foot", "feet"], point: [200, 405] },
  { id: "skin", name: "Skin and body surface", group: "Other", description: "The skin is the body's outer protective barrier.", keywords: ["skin", "body", "surface"], point: [254, 230] },
];

const ALIASES: Record<string, string[]> = {
  cardiac: ["heart"],
  dental: ["teeth", "mouth", "gums"],
  renal: ["kidney"],
  vision: ["eyes"],
  respiratory: ["lungs"],
};

// Selectable shapes follow the organ silhouettes in the educational SVG below.
// Regions without an organ silhouette (such as joints) retain their labeled map marker.
const ORGAN_SHAPES: Record<string, string> = {
  brain: "M185 43 C185 32 198 30 202 38 C210 30 220 39 216 49 C221 59 208 65 201 60 C192 66 181 57 186 49Z",
  eyes: "M174 67 Q181 60 188 67 Q181 74 174 67Z M212 67 Q219 60 226 67 Q219 74 212 67Z",
  ears: "M169 64 Q160 64 163 76 Q165 82 171 78Z M231 64 Q240 64 237 76 Q235 82 229 78Z",
  sinuses: "M195 72 Q200 69 205 72 L202 82 Q200 85 198 82Z",
  mouth: "M191 86 Q200 82 209 86 Q200 94 191 86Z",
  teeth: "M194 85 Q200 84 206 85 L205 88 Q200 89 195 88Z",
  throat: "M195 94 Q200 92 205 94 L205 111 Q200 114 195 111Z",
  lungs: "M194 119 C187 113 178 121 177 136 L178 158 Q187 165 196 154 L198 128Z M206 119 C213 113 222 121 223 136 L222 158 Q213 165 204 154 L202 128Z",
  heart: "M200 124 C191 113 181 122 185 134 C188 142 197 149 200 152 C203 149 212 142 215 134 C219 122 209 113 200 124Z",
  liver: "M171 181 Q180 172 197 177 L197 196 Q185 202 174 194 Q169 190 171 181Z",
  stomach: "M207 177 Q220 178 221 190 Q222 201 211 205 Q203 204 204 195 Q205 188 201 184Z",
  spleen: "M229 181 Q238 182 236 194 Q234 201 228 198Z",
  pancreas: "M183 203 Q193 198 207 202 Q216 204 214 208 Q202 211 188 209Z",
  intestines: "M183 213 Q200 207 217 213 L218 237 Q200 246 182 237Z",
  kidneys: "M173 212 Q164 209 164 220 Q165 232 176 233 Q182 226 178 218Z M227 212 Q236 209 236 220 Q235 232 224 233 Q218 226 222 218Z",
  bladder: "M192 248 Q200 243 208 248 Q211 259 200 264 Q189 259 192 248Z",
};

export function MedicalVisualization() {
  const [selectedId, setSelectedId] = useState("heart");
  const [query, setQuery] = useState("");
  const selected = REGIONS.find((region) => region.id === selectedId) ?? REGIONS[0];
  const [regionData, setRegionData] = useState<RegionRecords | null>(null);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState(false);
  const normalizedQuery = query.trim().toLowerCase();
  const searchTerms = [normalizedQuery, ...(ALIASES[normalizedQuery] ?? [])];
  const matches = !normalizedQuery
    ? REGIONS
    : REGIONS.filter((region) =>
        searchTerms.some((term) =>
          [region.name, region.group, ...region.keywords].some((value) =>
            value.toLowerCase().includes(term) || term.includes(value.toLowerCase()),
          ),
        ),
      );

  useEffect(() => {
    if (normalizedQuery && matches.length) setSelectedId(matches[0].id);
  }, [matches, normalizedQuery]);

  useEffect(() => {
    const controller = new AbortController();
    setRecordsLoading(true);
    setRecordsError(false);
    setRegionData(null);
    apiClient.get<RegionRecords>(`/medical-records/body-region/${encodeURIComponent(selectedId)}`, { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data.records) || !Array.isArray(data.documents) || !Array.isArray(data.appointments)) throw new Error("Invalid body-region response");
        setRegionData(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecordsError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRecordsLoading(false);
      });
    return () => controller.abort();
  }, [selectedId]);

  const selectRegion = (region: BodyRegion) => setSelectedId(region.id);

  return (
    <section aria-labelledby="health-map-title" className="overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <HeartPulse aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <h2 id="health-map-title" className="text-lg font-bold text-foreground">Human Health Map</h2>
            <p className="text-sm text-muted-foreground">Explore body regions, general education, and wellness activities.</p>
          </div>
        </div>
        <Link href="/dashboard/mental-wellness" className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Activity aria-hidden="true" className="h-4 w-4" /> Wellness tools
        </Link>
      </header>

      <label htmlFor="health-map-search" className="mt-5 block text-sm font-semibold text-foreground">Search your body</label>
      <div className="relative mt-2">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="health-map-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search organ, body part, or topic"
          className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {normalizedQuery && matches.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">No body regions match “{query}”. Try heart, eyes, teeth, stomach, kidney, back, knee, or lungs.</p>}

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-2xl border border-border bg-muted/20 p-3 sm:p-5">
          <svg viewBox="0 0 400 450" role="group" aria-label="Interactive front-view body map. Choose a body region." className="mx-auto block max-h-[560px] w-full max-w-[360px]">
            <defs>
              <linearGradient id="body-fill" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" className="[stop-color:var(--color-primary)]" stopOpacity=".12" />
                <stop offset="100%" className="[stop-color:var(--color-primary)]" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <g fill="url(#body-fill)" stroke="currentColor" strokeWidth="2" className="text-muted-foreground/50">
              <ellipse cx="200" cy="51" rx="28" ry="34" />
              <path d="M185 81 L181 99 L154 106 Q139 111 137 131 L151 193 L165 206 L169 268 Q200 284 231 268 L235 206 L249 193 L263 131 Q261 111 246 106 L219 99 L215 81Z" />
              <path d="M151 112 Q137 119 132 145 L114 219 Q111 233 121 238 Q131 240 136 225 L160 160 M249 112 Q263 119 268 145 L286 219 Q289 233 279 238 Q269 240 264 225 L240 160" />
              <path d="M171 267 L165 341 L163 410 Q169 424 185 420 L198 344 L202 344 L215 420 Q231 424 237 410 L235 341 L229 267" />
            </g>
            <g fill="none" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/30">
              <path d="M175 110 Q200 123 225 110 M173 123 Q200 136 227 123 M171 137 Q200 150 229 137 M171 151 Q200 164 229 151 M173 165 Q200 178 227 165" />
              <path d="M200 102 L200 266" strokeDasharray="3 4" />
            </g>
            <g stroke="currentColor" strokeWidth="1.5" className="text-primary/70">
              <path d="M184 47 Q200 32 216 47 Q214 62 200 68 Q186 62 184 47Z" fill="currentColor" fillOpacity=".22" />
              <ellipse cx="181" cy="67" rx="5" ry="3" fill="currentColor" fillOpacity=".22" />
              <ellipse cx="219" cy="67" rx="5" ry="3" fill="currentColor" fillOpacity=".22" />
              <path d="M200 115 C185 104 171 119 200 145 C229 119 215 104 200 115Z" fill="currentColor" fillOpacity=".25" />
              <path d="M183 121 Q164 122 165 153 Q166 171 187 166Z M217 121 Q236 122 235 153 Q234 171 213 166Z" fill="currentColor" fillOpacity=".1" />
              <path d="M171 184 Q174 171 198 177 L198 198 Q181 201 171 184Z M203 178 Q219 177 222 193 Q215 202 203 198Z" fill="currentColor" fillOpacity=".18" />
              <path d="M184 209 Q200 202 216 209 L219 239 Q200 251 181 239Z" fill="currentColor" fillOpacity=".08" />
              <path d="M179 214 Q169 207 168 224 Q172 236 181 231 M221 214 Q231 207 232 224 Q228 236 219 231" fill="currentColor" fillOpacity=".2" />
            </g>
            {REGIONS.map((region) => {
              const active = region.id === selectedId;
              const visible = !normalizedQuery || matches.some((match) => match.id === region.id);
              if (!visible) return null;
              const shape = ORGAN_SHAPES[region.id];
              return (
                <g
                  key={region.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Explore ${region.name}`}
                  aria-pressed={active}
                  className="cursor-pointer outline-none focus-visible:opacity-75"
                  onClick={() => selectRegion(region)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectRegion(region);
                    }
                  }}
                >
                  {shape ? <path d={shape} className={active ? "fill-primary/70 stroke-primary" : "fill-primary/20 stroke-primary/70 hover:fill-primary/45"} strokeWidth={active ? 2.5 : 1.5} /> : <>
                    <circle cx={region.point[0]} cy={region.point[1]} r="10" fill="transparent" />
                    <circle cx={region.point[0]} cy={region.point[1]} r={active ? 6 : 4} className={active ? "fill-primary stroke-background" : "fill-background stroke-primary"} strokeWidth={active ? 2 : 1.5} />
                  </>}
                  <title>{region.name}</title>
                </g>
              );
            })}
          </svg>
          <p className="text-center text-xs text-muted-foreground">Select a highlighted point or choose a body region from the list.</p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Matching body regions">
            {matches.slice(0, 12).map((region) => (
              <button
                key={region.id}
                type="button"
                aria-pressed={region.id === selectedId}
                onClick={() => selectRegion(region)}
                className={`rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  region.id === selectedId
                    ? "border-primary bg-primary/10 font-semibold text-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {region.name}
              </button>
            ))}
          </div>

          <article aria-live="polite" className="rounded-2xl border border-border bg-background p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{selected.group}</p>
            <h3 className="mt-1 text-xl font-bold text-foreground">{selected.name}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
            <section aria-labelledby="region-records-title" className="mt-4 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-start gap-2">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <h4 id="region-records-title" className="text-sm font-semibold text-foreground">Related records</h4>
                  {recordsLoading && <p role="status" className="mt-2 text-sm text-muted-foreground">Loading records…</p>}
                  {recordsError && <p role="alert" className="mt-2 text-sm text-destructive">Records could not be loaded. Please try selecting this region again.</p>}
                  {!recordsLoading && !recordsError && regionData && regionData.records.length === 0 && regionData.documents.length === 0 && regionData.appointments.length === 0 && (
                    <p className="mt-2 text-sm text-foreground">No relevant health records found. This does not indicate whether the region is healthy.</p>
                  )}
                  {regionData && (regionData.records.length > 0 || regionData.documents.length > 0 || regionData.appointments.length > 0) && (
                    <ul className="mt-2 space-y-2">
                      {regionData.records.map((record) => (
                        <li key={`record-${record.id}`} className="rounded-lg border border-border bg-background p-3">
                          <Link href={`/dashboard/medical-records/record/${record.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                            {record.diagnosis || record.chief_complaint}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">Medical record · {new Date(record.created_at).toLocaleDateString()}</p>
                        </li>
                      ))}
                      {regionData.documents.map((document) => (
                        <li key={`document-${document.id}`} className="rounded-lg border border-border bg-background p-3">
                          <Link href={`/api/documents/${document.id}/download`} target="_blank" className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline">
                            <FileText aria-hidden="true" className="h-4 w-4" /> {document.original_filename}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">{document.document_category} · {new Date(document.upload_date).toLocaleDateString()}</p>
                          {document.description && <p className="mt-1 text-sm text-muted-foreground">{document.description}</p>}
                        </li>
                      ))}
                      {regionData.appointments.map((appointment) => (
                        <li key={`appointment-${appointment.id}`} className="rounded-lg border border-border bg-background p-3">
                          <Link href="/dashboard/appointments" className="font-medium text-primary underline-offset-4 hover:underline">
                            Appointment · {appointment.reason}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">{new Date(`${appointment.appointment_date}T00:00:00`).toLocaleDateString()} · {appointment.status.replaceAll("_", " ")}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
            {selected.wellness && (
              <section className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4" aria-labelledby="region-wellness-title">
                <div className="flex items-center gap-2 text-primary">
                  <Activity aria-hidden="true" className="h-4 w-4" />
                  <h4 id="region-wellness-title" className="text-sm font-semibold">General wellness activity</h4>
                </div>
                <p className="mt-2 font-medium text-foreground">{selected.wellness.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{selected.wellness.duration} · {selected.wellness.difficulty}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{selected.wellness.instructions}</p>
              </section>
            )}
            <p className="mt-4 text-xs text-muted-foreground">Wellness information is educational, not treatment or diagnosis. Stop if you experience pain, dizziness, breathing difficulty, or other concerning symptoms.</p>
            <Link href="/dashboard/ai" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <Sparkles aria-hidden="true" className="h-4 w-4" /> Ask Velora
            </Link>
          </article>
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <Eye aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Illustration is a simplified educational guide, not a clinical anatomy reference.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
