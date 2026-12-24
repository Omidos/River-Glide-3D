# VIRVEL Engine — River Glide 3D

**VIRVEL** = Variabel Intelligent Rendering för Värld, Energi & Ljus.
Egen motoridé byggd 2026-12-24 för att kombinera vår detalj/flygkänsla
med den öppna världen i Omidos/River-Glide-3D (inspiration från
dokumenterade funktioner; ingen kod kopierad från repot).

## Kärnidén: perceptuell frame-budget

Fasta grafiklägen slösar budget där ögat inte tittar. VIRVEL fördelar
varje bildrutas budget efter visuell vikt:

1. **Kontinuerlig dynamisk upplösning (DRS) först.** Upplösningen andas
   i små steg (62–112 %) innan detalj-tier byts, så bilden aldrig
   hoppar mellan lägen. Tier (Eko/Balans/Hög/Max) byts först när DRS
   nått golv/tak och FPS ändå ligger fel.
2. **Prediktiv chunk-streaming.** Siktsträckan växer med hastigheten
   (flygvektorn), så världen förbereds dit planet är på väg — extra
   viktigt med afterburner.
3. **Instancing + CPU-culling med kompaktering.** Städer, skyline,
   vindkraft, öar och båtar är InstancedMesh; varje frame kompakteras
   bara det synliga fönstret till instanslistan. Hundratals objekt,
   en handfull draw calls för hela öppna världen.
4. **Impostors vid horisonten.** Fjärr-skyline är platta silhuetter i
   dimma; detalj bor nära planet och vid landmärken.
5. **Enhetskänsla.** GPU-namn, kärnor, minne, mobil/pek, batteri och
   värmestruypning (FPS-fall från topp) sätter startnivå och tak.
   FPS-vakten mäter verklig bildtid och justerar mjukt.
6. **Världsstationära objekt.** Allt härleds ur `worldTravel` och
   `centerX(W)` där W är konstant för ett fast objekt — inget driver
   i sidled, allt närmar sig genom perspektiv (flygkänslan bevaras).

## Öppen värld som lades till

- Stadsdistrikt (360 byggnader, fönstertextur, tänds i skymning/natt)
- Fjärr-skyline, vindkraftverk med roterande blad, öar, båttrafik,
  gatljus längs strandvägen
- Landmärken med POI-upptäckt (+250, namnbanner): Fyrholmen (roterande
  ljusstråle), Pariserhjulet, Höjdstaden (slott), Vulkanön,
  Containerkajen (hamnkranar)
- Afterburner: håll **B** eller blixtknappen (höger sida). Laddning
  100, dränering 28/s, laddning 18/s, hastighet ×(1+0,62), violett/gul
  låga och FOV-kick — samma siffror som GitHub-versionens boost.

Kontroller oförändrade: stick vänster, skjut höger, rulla bredvid.

## Mätning (headless, SwiftShader = mjukvarurendering)

- Startskärm + gameplay renderar, inga konsolfel, ingen felruta.
- 43 FPS i Eko på ren CPU-rendering (SwiftShader), ~51k trianglar,
  358 draw calls totalt, 64 synliga öppna-värld-objekt i bild.
- `window.__RG_STATS` exponerar fps/tier/DRS/drawCalls/trianglar/
  CPU-/GPU-ms för mätning på riktig enhet.

## Ärliga gränser

- Det här är WebGL2 i en webbläsarflik, inte en AAA-motor på konsol.
  GTA 6 har år av art-team, fotogrammetri, ray tracing och
  hårdvarunära optimering — det når vi inte, och vi påstår det inte.
- Vinsten är densitet per watt: mycket att se, mjuk FPS-kurva och
  auto-inställning från svag mobil till stark dator i samma fil.
- Riktig mobil-GPU och termik är inte testade — Omids telefon är facit,
  särskilt landskap och före bossvisning.
- Nästa steg om vi vill närmare GitHub-versionen: Blender-GLB-props
  med LOD, regionband i en persistent karta, Web Worker för
  tile-generering, WebGPU-väg där den är stabil.
