export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none motion-reduce:hidden"
    >
      {/* 1. Subtle, Stable Atmospheric Ambient Radial Glows (GPU Accelerated) */}
      <div className="absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-teal-500/10 dark:bg-teal-400/12 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/3 -right-40 h-[38rem] w-[38rem] rounded-full bg-emerald-500/8 dark:bg-emerald-400/10 blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-40 left-1/4 h-[34rem] w-[34rem] rounded-full bg-cyan-500/8 dark:bg-cyan-400/10 blur-[100px] pointer-events-none" />

      {/* 2. Static Clinical Grid Pattern */}
      <svg className="absolute inset-0 h-full w-full stroke-primary/10 [mask-image:radial-gradient(100%_100%_at_top_right,white,transparent)]">
        <defs>
          <pattern id="velora-medical-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M.5 48V.5H48" fill="none" strokeDasharray="3 3" />
            <circle cx="24" cy="24" r="1" className="fill-primary/20" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" strokeWidth="0" fill="url(#velora-medical-grid)" />
      </svg>

      {/* 3. Real Active Live ECG Heartbeat Rhythm Cardiogram (Hospital Bedside Monitor Style) */}
      <div className="absolute top-1/2 left-0 right-0 h-40 -translate-y-1/2 overflow-hidden pointer-events-none opacity-50 dark:opacity-65">
        {/* Subtle Base Reference Trace Line */}
        <svg
          viewBox="0 0 1600 120"
          preserveAspectRatio="none"
          className="w-full h-full stroke-primary/20 dark:stroke-primary/25 fill-none stroke-[1.2]"
        >
          <path
            d="
              M0,60 
              L120,60 
              L135,52 L145,60 
              L155,60 
              L165,72 L175,18 L185,98 L195,50 L205,65 L215,60 
              L240,60 
              L260,48 L280,60 
              L480,60 
              L495,52 L505,60 
              L515,60 
              L525,72 L535,18 L545,98 L555,50 L565,65 L575,60 
              L600,60 
              L620,48 L640,60 
              L840,60 
              L855,52 L865,60 
              L875,60 
              L885,72 L895,18 L905,98 L915,50 L925,65 L935,60 
              L960,60 
              L980,48 L1000,60 
              L1200,60 
              L1215,52 L1225,60 
              L1235,60 
              L1245,72 L1255,18 L1265,98 L1275,50 L1285,65 L1295,60 
              L1320,60 
              L1340,48 L1360,60 
              L1600,60
            "
          />
        </svg>

        {/* Dynamic Glowing Live Cardiac Trace Wave (Synchronized Sweep) */}
        <div className="absolute inset-0">
          <svg
            viewBox="0 0 1600 120"
            preserveAspectRatio="none"
            className="w-full h-full stroke-primary dark:stroke-teal-300 fill-none stroke-[2.4] animate-ecg filter drop-shadow-[0_0_10px_rgba(15,157,138,0.8)]"
          >
            <path
              d="
                M0,60 
                L120,60 
                L135,52 L145,60 
                L155,60 
                L165,72 L175,18 L185,98 L195,50 L205,65 L215,60 
                L240,60 
                L260,48 L280,60 
                L480,60 
                L495,52 L505,60 
                L515,60 
                L525,72 L535,18 L545,98 L555,50 L565,65 L575,60 
                L600,60 
                L620,48 L640,60 
                L840,60 
                L855,52 L865,60 
                L875,60 
                L885,72 L895,18 L905,98 L915,50 L925,65 L935,60 
                L960,60 
                L980,48 L1000,60 
                L1200,60 
                L1215,52 L1225,60 
                L1235,60 
                L1245,72 L1255,18 L1265,98 L1275,50 L1285,65 L1295,60 
                L1320,60 
                L1340,48 L1360,60 
                L1600,60
              "
            />
          </svg>
        </div>

        {/* Real Phosphor Scan Head with Fade Trail */}
        <div className="absolute top-0 bottom-0 w-36 animate-phosphor-sweep pointer-events-none bg-gradient-to-r from-transparent via-primary/30 dark:via-teal-300/40 to-white/60 dark:to-teal-200/90 filter blur-sm" />
      </div>
    </div>
  );
}
