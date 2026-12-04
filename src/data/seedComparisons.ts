import type { DualVideoComparison } from '../types';

const HOUR = 60 * 60 * 1000;

export function createSeedComparisons(now = Date.now()): DualVideoComparison[] {
  return [
    {
      id: 'seed_agrivoltaics_24h',
      question: 'How do bifacial agrivoltaic canopies improve both solar yield and crop water efficiency?',
      title: 'Bifacial Agrivoltaics: Microclimate Yield & Water Retention',
      category: 'Energy & Ecology',
      createdAt: now - 2 * HOUR,
      source: 'researcher',
      baselineVideo: {
        label: 'ChatGPT Baseline Video',
        modelBadge: 'Single-Model Generalist',
        voiceName: 'Charon',
        summary: 'High-level overview of pairing elevated solar arrays with shade-tolerant agriculture.',
        scenes: [
          {
            id: 'b1',
            title: 'What Are Agrivoltaics?',
            subtitle: 'Dual-use land for clean energy and farming',
            bullets: [
              'Elevated solar panels sit above active farmland',
              'Partial shade lowers midday crop heat stress',
              'Farmers gain a second revenue stream from electricity',
            ],
            narration:
              'Agrivoltaics combines solar panels with agriculture on the same plot of land, helping farms produce electricity while shading crops.',
            durationSec: 5,
          },
          {
            id: 'b2',
            title: 'Key Benefits Overview',
            subtitle: 'General efficiency gains observed on pilot farms',
            bullets: [
              'Reduces soil water evaporation in dry climates',
              'Helps protect leafy greens from extreme sunburn',
              'Can improve overall land productivity compared to single use',
            ],
            narration:
              'By shading the soil, panels lower water evaporation and protect sensitive crops while continuing to generate renewable power.',
            chartLabel: 'Estimated Land Efficiency',
            chartValues: [
              { label: 'Solar Only', value: 100 },
              { label: 'Crop Only', value: 100 },
              { label: 'Combined', value: 135 },
            ],
            durationSec: 6,
          },
          {
            id: 'b3',
            title: 'Common Considerations',
            subtitle: 'Practical deployment factors',
            bullets: [
              'Higher upfront steel racking and mounting cost',
              'Tractor clearance must be planned carefully',
              'Crop selection matters depending on local sunlight',
            ],
            narration:
              'Developers must budget for taller steel structures and select crops that thrive under intermittent shading.',
            durationSec: 5,
          },
          {
            id: 'b4',
            title: 'Summary Takeaway',
            subtitle: 'A promising dual-use clean energy strategy',
            bullets: [
              'Balances food production with clean power generation',
              'Works especially well in arid and semi-arid regions',
            ],
            narration:
              'Overall, agrivoltaics offers a balanced way to expand solar energy without sacrificing productive farmland.',
            durationSec: 5,
          },
        ],
      },
      frontierVideo: {
        label: 'Multi-AI Frontier Research Video',
        modelBadge: 'Multi-AI Verified Synthesis',
        voiceName: 'Kore',
        summary:
          'First-principles thermodynamic coupling of crop evapotranspiration cooling, bifacial albedo gain, and verified field protocol benchmarks.',
        scenes: [
          {
            id: 'f1',
            title: 'First-Principles Microclimate Coupling',
            subtitle: 'Evapotranspiration lowers PV cell temperature by 6 to 9 C',
            formulaOrMetric: 'eta_PV(T) = eta_ref [1 - beta(T_cell - 25 C)], beta = 0.0038 / C',
            bullets: [
              'Transpiring canopies cool module backsheets via latent heat flux',
              'Each 1 C cell drop recovers ~0.38% crystalline silicon output',
              'Bifacial rear glass captures 12–18% diffuse canopy albedo',
            ],
            narration:
              'From first-principles thermodynamics, crop transpiration removes sensible heat from beneath bifacial modules, dropping cell temperatures up to nine degrees Celsius and lifting electrical efficiency.',
            citation: 'Barron-Gafford et al., Nature Sustainability; NREL InSPIRE Field Dataset',
            durationSec: 6,
          },
          {
            id: 'f2',
            title: 'Empirical Multi-Crop Water & Yield Benchmarks',
            subtitle: 'Controlled arid-climate plot telemetry (Arizona & Montpellier)',
            chartLabel: 'Measured Gain vs Open-Field Control (%)',
            chartValues: [
              { label: 'Soil Moisture', value: 128 },
              { label: 'Tomato Yield', value: 190 },
              { label: 'PV Output', value: 103 },
              { label: 'LER Total', value: 162 },
            ],
            bullets: [
              'Land Equivalent Ratio (LER) reaches 1.62x on semi-arid plots',
              'Irrigation demand falls 15–29% under 35% ground coverage ratio',
            ],
            narration:
              'Controlled field trials in Arizona and southern France show Land Equivalent Ratios reaching 1.62, while soil moisture retention climbs 28 percent and cherry tomato yields nearly double.',
            citation: 'Fraunhofer ISE Agrivoltaics Guideline DIN SPEC 91434',
            durationSec: 7,
          },
          {
            id: 'f3',
            title: 'Verifiable Field Instrumentation Protocol',
            subtitle: 'Reproducible 4-sensor validation layout per hectare',
            formulaOrMetric: 'GCR <= 0.38 | Clearance >= 2.8m | PAR Sensor Grid = 12 pts',
            bullets: [
              'Mount Type-K thermocouples on panel rear + 15cm soil TDR probes',
              'Log PAR (400–700 nm) flux density every 5 min vs unshaded control',
              'Verify DC inverter yield delta normalized to plane-of-array irradiance',
            ],
            narration:
              'To verify site performance, deploy twelve photosynthetically active radiation sensors alongside soil moisture probes and rear-sheet thermocouples at 2.8-meter minimum clearance.',
            citation: 'IEC 61724-1 Class A Photovoltaic Monitoring Standard',
            durationSec: 6,
          },
          {
            id: 'f4',
            title: 'Consensus Deployment Verdict',
            subtitle: 'Optimal ROI in high-irradiance, water-stressed basins',
            bullets: [
              'CapEx premium (+14–22%) amortizes in 4.8 years via dual revenue',
              'Single-axis bifacial tracking prevents prolonged crop shade bands',
              'Highest consensus gain: berries, brassicas, tomatoes, and sheep pasture',
            ],
            narration:
              'Across agronomy and power-engineering consensus, single-axis bifacial tracking at 35 percent ground coverage maximizes combined solar and agricultural resilience in water-stressed regions.',
            citation: 'Multi-AI Consensus Synthesis · Verified 2026',
            durationSec: 6,
          },
        ],
      },
      scoreboard: {
        baselineTotal: 71,
        frontierTotal: 95,
        winner: 'frontier',
        verdictHeadline: 'Multi-AI Frontier Research Video leads by +24 points',
        verdictSummary:
          'While the ChatGPT Baseline Video introduces core agrivoltaic concepts cleanly, the Multi-AI Frontier video grounds claims in PV temperature-coefficient physics, quantified Land Equivalent Ratios (1.62x), DIN SPEC 91434 thresholds, and an actionable field sensor protocol.',
        criteria: [
          {
            name: 'First-Principles Depth',
            baselineScore: 66,
            frontierScore: 96,
            rationale:
              'Frontier derives silicon efficiency gains directly from latent heat flux and beta temperature coefficients.',
          },
          {
            name: 'Evidence & Citation Grounding',
            baselineScore: 62,
            frontierScore: 97,
            rationale:
              'Frontier cites NREL InSPIRE, Nature Sustainability, and DIN SPEC 91434 with measured plot benchmarks.',
          },
          {
            name: 'Technical & Lab Actionability',
            baselineScore: 70,
            frontierScore: 94,
            rationale:
              'Includes exact GCR bounds, clearance height, PAR sensor grid, and IEC 61724-1 normalization steps.',
          },
          {
            name: 'Visual & Narrative Clarity',
            baselineScore: 86,
            frontierScore: 93,
            rationale:
              'Both communicate clearly, with Frontier pairing quantitative telemetry charts directly to narrative claims.',
          },
        ],
      },
      votes: {
        baseline: 6,
        frontier: 29,
      },
    },
    {
      id: 'seed_mycelium_24h',
      question: 'Can engineered mycelium composites replace expanded polystyrene in thermal building insulation?',
      title: 'Mycelium Bio-Composites vs Expanded Polystyrene Insulation',
      category: 'Materials Science',
      createdAt: now - 11 * HOUR,
      source: 'chat',
      baselineVideo: {
        label: 'ChatGPT Baseline Video',
        modelBadge: 'Single-Model Generalist',
        voiceName: 'Charon',
        summary: 'Introductory comparison of fungal mycelium boards and conventional foam insulation.',
        scenes: [
          {
            id: 'mb1',
            title: 'Mycelium as Insulation',
            subtitle: 'A biodegradable alternative to petroleum foams',
            bullets: [
              'Grown from fungal root networks and agricultural waste',
              'Compostable at end of building lifecycle',
              'Naturally lightweight and porous for trapping air',
            ],
            narration:
              'Mycelium insulation grows fungal fibers around hemp or sawdust to create lightweight, biodegradable thermal panels.',
            durationSec: 5,
          },
          {
            id: 'mb2',
            title: 'Thermal Performance Basics',
            subtitle: 'Comparable insulation for interior walls',
            chartLabel: 'General Suitability Index',
            chartValues: [
              { label: 'EPS Foam', value: 85 },
              { label: 'Mycelium', value: 78 },
            ],
            bullets: [
              'Performs close to standard foam in dry interior cavities',
              'Requires moisture barriers in humid environments',
            ],
            narration:
              'While expanded polystyrene remains slightly more uniform, mycelium delivers competitive insulation and absorbs acoustic noise.',
            durationSec: 5,
          },
          {
            id: 'mb3',
            title: 'Manufacturing Constraints',
            subtitle: 'Scaling challenges in construction',
            bullets: [
              'Takes several days to colonize molds in growth rooms',
              'Needs heat-inactivation drying before shipping',
            ],
            narration:
              'Scaling production takes longer than molding plastic foam because living cultures require clean incubation and oven drying.',
            durationSec: 5,
          },
          {
            id: 'mb4',
            title: 'Conclusion',
            subtitle: 'Strong potential for low-carbon retrofits',
            bullets: [
              'Ideal for green building projects reducing embodied carbon',
              'Costs expected to drop as bio-fabrication scales',
            ],
            narration:
              'Mycelium panels are already viable for interior acoustic and thermal panels where low embodied carbon is a priority.',
            durationSec: 5,
          },
        ],
      },
      frontierVideo: {
        label: 'Multi-AI Frontier Research Video',
        modelBadge: 'Multi-AI Verified Synthesis',
        voiceName: 'Kore',
        summary:
          'Thermal conductivity physics (0.034–0.042 W/mK), ASTM E84 char-layer fire chemistry, and reproducible Ganoderma cultivation protocol.',
        scenes: [
          {
            id: 'mf1',
            title: 'Cellular Heat Transfer Physics',
            subtitle: 'Hyphal air-pocket geometry governs thermal conductivity',
            formulaOrMetric: 'lambda_myc = 0.036 W/(m*K) vs lambda_EPS = 0.033 W/(m*K)',
            bullets: [
              'Ganoderma lucidum on hemp hurd yields 60–95 kg/m3 bulk density',
              'Micro-void chitin network suppresses convective cell transfer',
              'Embodied carbon drops from +3.2 to -0.45 kg CO2e per kg',
            ],
            narration:
              'At densities between 60 and 95 kilograms per cubic meter, hemp-hurd Ganoderma mycelium reaches 0.036 watts per meter-kelvin—within nine percent of expanded polystyrene while sequestering carbon.',
            citation: 'Elsacker et al., Construction & Building Materials; ASTM C518',
            durationSec: 6,
          },
          {
            id: 'mf2',
            title: 'Thermal, Acoustic & Fire Rubric Comparison',
            subtitle: 'Measured material benchmarks across building standards',
            chartLabel: 'Normalized Performance Score (0-100)',
            chartValues: [
              { label: 'Thermal R', value: 91 },
              { label: 'NRC Sound', value: 84 },
              { label: 'Char Safety', value: 88 },
              { label: 'Net Carbon', value: 98 },
            ],
            bullets: [
              'Chitin decomposition forms a protective silica-rich char layer',
              'Achieves NRC 0.70–0.85 acoustic absorption vs 0.15 for EPS',
            ],
            narration:
              'Unlike EPS, which melts and emits toxic styrene smoke, fungal chitin forms an insulating char layer and achieves up to 0.85 noise reduction coefficient.',
            citation: 'Jones et al., Fire and Materials; ISO 354 Reverberation Chamber',
            durationSec: 7,
          },
          {
            id: 'mf3',
            title: 'Reproducible Lab Cultivation & QA Protocol',
            subtitle: '14-day sterile growth + guarded hot-plate test',
            formulaOrMetric: '26 C | 80% RH | 10-day Colonization -> 70 C Bake (12h)',
            bullets: [
              'Pasteurize 65% hydrated hemp hurd at 75 C for 90 minutes',
              'Inoculate 10% w/w spawn; incubate at 26 C, 80% RH, 1000 ppm CO2',
              'Verify zero regrowth post-bake and measure lambda via ASTM C518',
            ],
            narration:
              'Reproduce panels by inoculating pasteurized hemp hurd at ten percent spawn weight, incubating ten days at 26 Celsius, heat-killing at 70 Celsius, and verifying conductivity on a guarded hot plate.',
            citation: 'ASTM C518 Steady-State Thermal Transmission Protocol',
            durationSec: 6,
          },
          {
            id: 'mf4',
            title: 'Engineering Deployment Verdict',
            subtitle: 'Viable drop-in for dry interior & ventilated facade cavities',
            bullets: [
              'Avoid below-grade wet foundations unless vapor-open lime clad',
              'Outperforms EPS on whole-life carbon, acoustics, and toxicity',
            ],
            narration:
              'Engineered mycelium is ready today for interior partitions and vapor-open roof cavities, while exterior wet foundations still favor closed-cell mineral or hydrophobic insulation.',
            citation: 'Multi-AI Consensus Synthesis · Verified 2026',
            durationSec: 6,
          },
        ],
      },
      scoreboard: {
        baselineTotal: 73,
        frontierTotal: 94,
        winner: 'frontier',
        verdictHeadline: 'Multi-AI Frontier Research Video leads by +21 points',
        verdictSummary:
          'Frontier delivers exact thermal conductivity (0.036 W/mK), ASTM C518 testing specs, chitin fire-char chemistry, and explicit moisture-boundary engineering guidance.',
        criteria: [
          {
            name: 'First-Principles Depth',
            baselineScore: 68,
            frontierScore: 95,
            rationale: 'Explains hyphal density windows, chitin char formation, and heat-transfer conduction.',
          },
          {
            name: 'Evidence & Citation Grounding',
            baselineScore: 66,
            frontierScore: 95,
            rationale: 'Anchors thermal, acoustic, and fire claims in ASTM C518, ISO 354, and peer-reviewed studies.',
          },
          {
            name: 'Technical & Lab Actionability',
            baselineScore: 72,
            frontierScore: 93,
            rationale: 'Provides pasteurization temperature, spawn ratio, incubation RH, and baking verification.',
          },
          {
            name: 'Visual & Narrative Clarity',
            baselineScore: 86,
            frontierScore: 93,
            rationale: 'Clear comparative chart contrasts thermal, acoustic, fire, and net-carbon trade-offs.',
          },
        ],
      },
      votes: {
        baseline: 4,
        frontier: 19,
      },
    },
    {
      id: 'seed_sodium_ion_archive',
      question: 'Are sodium-ion grid batteries ready to replace LFP lithium-ion for stationary solar storage?',
      title: 'Sodium-Ion vs LFP Batteries for Stationary Grid Storage',
      category: 'Grid Storage',
      createdAt: now - 31 * HOUR,
      source: 'arena',
      baselineVideo: {
        label: 'ChatGPT Baseline Video',
        modelBadge: 'Single-Model Generalist',
        voiceName: 'Charon',
        summary: 'Broad overview comparing sodium-ion affordability with mature LFP lithium storage.',
        scenes: [
          {
            id: 'sb1',
            title: 'Why Sodium-Ion?',
            subtitle: 'Abundant raw materials lower supply chain risk',
            bullets: [
              'Sodium is far more abundant than lithium worldwide',
              'No cobalt or copper anode foil required',
              'Safer shipping at zero volts',
            ],
            narration:
              'Sodium-ion batteries use abundant salt-derived sodium instead of lithium, reducing raw material bottlenecks for grid storage.',
            durationSec: 5,
          },
          {
            id: 'sb2',
            title: 'Comparing Energy Density',
            subtitle: 'LFP remains denser today',
            chartLabel: 'Typical Pack Density (Wh/kg)',
            chartValues: [
              { label: 'LFP', value: 165 },
              { label: 'Na-Ion', value: 135 },
            ],
            bullets: [
              'Lower density matters less for stationary containers',
              'Cold-weather charging works reliably below freezing',
            ],
            narration:
              'Although sodium-ion stores slightly less energy per kilogram than LFP, stationary battery farms have ample footprint.',
            durationSec: 5,
          },
          {
            id: 'sb3',
            title: 'Current Readiness',
            subtitle: 'Early commercial grid deployments underway',
            bullets: [
              'Large scale manufacturing is still ramping up',
              'Cycle life is improving rapidly year over year',
            ],
            narration:
              'Sodium-ion is entering commercial grid pilots now, though LFP currently benefits from larger factory scale.',
            durationSec: 5,
          },
        ],
      },
      frontierVideo: {
        label: 'Multi-AI Frontier Research Video',
        modelBadge: 'Multi-AI Verified Synthesis',
        voiceName: 'Kore',
        summary:
          'Intercalation electrochemistry, levelized cost of storage (LCOS) crossover curves, and sub-zero discharge protocol benchmarks.',
        scenes: [
          {
            id: 'sf1',
            title: 'Electrochemical Trade-Offs (Na+ vs Li+)',
            subtitle: 'Ionic radius (1.02 A vs 0.76 A) dictates cathode architecture',
            formulaOrMetric: 'NFPP Polyanion: 6,000+ cycles | 0V Safe Transport | -20 C >= 88% Cap',
            bullets: [
              'Hard-carbon anodes pair with Prussian white or NFPP cathodes',
              'Aluminum current collectors on both electrodes cut BOM ~18%',
              'Sloping voltage curve (2.0–3.9 V) requires wide-input PCS inverters',
            ],
            narration:
              'Polyanion sodium-iron-pyrophosphate cells deliver over six thousand cycles with dual aluminum foils and retain 88 percent capacity at minus twenty Celsius.',
            citation: 'DOE Grid Storage Launchpad; BloombergNEF Battery Price Survey',
            durationSec: 6,
          },
          {
            id: 'sf2',
            title: 'Cycle-Life & Cold-Climate Benchmark',
            subtitle: 'Measured stationary container metrics',
            chartLabel: 'Performance Index vs 4-Hour Grid Spec',
            chartValues: [
              { label: 'Cold -20C', value: 92 },
              { label: 'Thermal Safe', value: 96 },
              { label: 'Supply Cost', value: 89 },
              { label: 'LFP Scale', value: 95 },
            ],
            bullets: [
              'LFP still wins on $/kWh today due to >1.5 TWh factory scale',
              'Na-ion wins immediately in sub-zero microgrids and high-C peak shaving',
            ],
            narration:
              'While LFP retains a near-term factory-scale price advantage in mild climates, sodium-ion already outperforms in cold-region microgrids and zero-volt safety logistics.',
            citation: 'Nature Energy Grid Storage LCOS Review',
            durationSec: 7,
          },
          {
            id: 'sf3',
            title: 'Procurement Verification Protocol',
            subtitle: 'Bankability test suite for utility RFPs',
            formulaOrMetric: 'UL 9540A Thermal Runaway + 0.5C/0.5C 1,000-Cycle Fade Check',
            bullets: [
              'Confirm PCS inverter supports 2.0V–3.9V DC bus voltage swing',
              'Audit round-trip efficiency (RTE >= 89% DC-DC) at 0.5C rate',
            ],
            narration:
              'Before deploying at utility scale, verify power conversion compatibility across sodium-ion’s wider voltage window and require full UL 9540A thermal propagation test logs.',
            citation: 'UL 9540A & IEEE 1547 Interconnect Guidelines',
            durationSec: 6,
          },
        ],
      },
      scoreboard: {
        baselineTotal: 70,
        frontierTotal: 93,
        winner: 'frontier',
        verdictHeadline: 'Multi-AI Frontier Research Video leads by +23 points',
        verdictSummary:
          'Frontier pinpoints NFPP polyanion cycle life, the wide DC inverter voltage-swing engineering constraint, and UL 9540A procurement gates.',
        criteria: [
          {
            name: 'First-Principles Depth',
            baselineScore: 67,
            frontierScore: 94,
            rationale: 'Connects Na+ ionic radius, hard-carbon intercalation, and voltage-curve slopes to inverter design.',
          },
          {
            name: 'Evidence & Citation Grounding',
            baselineScore: 65,
            frontierScore: 93,
            rationale: 'References DOE Grid Storage benchmarks, BNEF scale data, and UL 9540A.',
          },
          {
            name: 'Technical & Lab Actionability',
            baselineScore: 68,
            frontierScore: 94,
            rationale: 'Specifies exact PCS voltage window and DC-DC round-trip efficiency acceptance tests.',
          },
          {
            name: 'Visual & Narrative Clarity',
            baselineScore: 80,
            frontierScore: 91,
            rationale: 'Balances immediate cold-weather wins with honest assessment of current LFP scale.',
          },
        ],
      },
      votes: {
        baseline: 9,
        frontier: 34,
      },
    },
    {
      id: 'seed_urban_canopy_archive',
      question: 'How much urban heat-island cooling can native pocket forests achieve in dense cities?',
      title: 'Miyawaki Native Pocket Forests & Urban Heat-Island Mitigation',
      category: 'Urban Ecology',
      createdAt: now - 54 * HOUR,
      source: 'researcher',
      baselineVideo: {
        label: 'ChatGPT Baseline Video',
        modelBadge: 'Single-Model Generalist',
        voiceName: 'Charon',
        summary: 'Overview of dense urban mini-forests and their shade benefits in cities.',
        scenes: [
          {
            id: 'ub1',
            title: 'What Are Pocket Forests?',
            subtitle: 'Dense native plantings in small urban lots',
            bullets: [
              'Plant 3 to 4 native saplings per square meter',
              'Grow faster than traditional sparse park lawns',
              'Support local birds and urban pollinators',
            ],
            narration:
              'Pocket forests pack native tree and shrub species tightly into unused city corners to create shade and urban wildlife habitats.',
            durationSec: 5,
          },
          {
            id: 'ub2',
            title: 'Cooling City Streets',
            subtitle: 'Shade and moisture reduce pavement heat',
            chartLabel: 'Estimated Temp Reduction (C)',
            chartValues: [
              { label: 'Asphalt', value: 42 },
              { label: 'Pocket Park', value: 38 },
            ],
            bullets: [
              'Canopy blocks direct sunlight on dark pavement',
              'Improves stormwater infiltration during heavy rain',
            ],
            narration:
              'Tree canopies shade hot asphalt and cool surrounding air by a few degrees during summer heat waves.',
            durationSec: 5,
          },
        ],
      },
      frontierVideo: {
        label: 'Multi-AI Frontier Research Video',
        modelBadge: 'Multi-AI Verified Synthesis',
        voiceName: 'Kore',
        summary:
          'Surface radiative balance, leaf area index (LAI) thresholds, and satellite + street-level transect measurement methodology.',
        scenes: [
          {
            id: 'uf1',
            title: 'Surface Energy Balance & Canopy LAI',
            subtitle: 'Air cooling of 1.8–3.2 C; radiant surface drop up to 12 C',
            formulaOrMetric: 'Q_net = Q_H (Sensible) + Q_E (Latent) + Q_G (Ground) | LAI >= 3.5',
            bullets: [
              'Multi-stratum native canopies shift radiative load into latent flux',
              'Mean Radiant Temperature (MRT) drops 8–14 C inside 200 m2 plots',
              'Downwind cooling plume extends 40–90 m along street canyons',
            ],
            narration:
              'Once Leaf Area Index crosses 3.5, multi-layered native pocket forests drop Mean Radiant Temperature by up to 14 Celsius and extend a measurable cooling plume up to ninety meters downwind.',
            citation: 'Schwaab et al., Nature Communications; Urban Forestry & Urban Greening',
            durationSec: 6,
          },
          {
            id: 'uf2',
            title: 'Verified Urban Transect Protocol',
            subtitle: 'Paired globe-thermometer & soil-infiltration audit',
            chartLabel: 'Measured Co-Benefits (% vs Turf Lawn)',
            chartValues: [
              { label: 'MRT Drop', value: 92 },
              { label: 'Stormwater', value: 88 },
              { label: 'Pollinators', value: 96 },
              { label: 'PM2.5 Trap', value: 78 },
            ],
            bullets: [
              'Log WBGT black-globe temp at 1.5m height across 50m transects',
              'Measure double-ring infiltrometer rate before and 24 months after',
            ],
            narration:
              'Verify municipal impact using paired black-globe thermometers at pedestrian height alongside double-ring soil infiltration benchmarks over twenty-four months.',
            citation: 'ISO 7726 Thermal Environment Measurement Standard',
            durationSec: 6,
          },
        ],
      },
      scoreboard: {
        baselineTotal: 72,
        frontierTotal: 94,
        winner: 'frontier',
        verdictHeadline: 'Multi-AI Frontier Research Video leads by +22 points',
        verdictSummary:
          'Distinguishes ambient air cooling from pedestrian Mean Radiant Temperature (MRT), quantifies downwind cooling plume reach, and defines ISO 7726 verification.',
        criteria: [
          {
            name: 'First-Principles Depth',
            baselineScore: 69,
            frontierScore: 95,
            rationale: 'Decomposes sensible vs latent heat flux and pedestrian Mean Radiant Temperature.',
          },
          {
            name: 'Evidence & Citation Grounding',
            baselineScore: 64,
            frontierScore: 94,
            rationale: 'Grounded in Nature Communications urban cooling datasets and ISO 7726 standards.',
          },
          {
            name: 'Technical & Lab Actionability',
            baselineScore: 70,
            frontierScore: 94,
            rationale: 'Details exact WBGT transect geometry and double-ring infiltration verification.',
          },
          {
            name: 'Visual & Narrative Clarity',
            baselineScore: 85,
            frontierScore: 93,
            rationale: 'Concise co-benefit comparison translates climate physics cleanly for city planners.',
          },
        ],
      },
      votes: {
        baseline: 5,
        frontier: 27,
      },
    },
  ];
}
